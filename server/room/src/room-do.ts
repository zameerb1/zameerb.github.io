import { DurableObject } from "cloudflare:workers";
import {
  assignSeat,
  parseClientMessage,
  ROOM_CAPACITY,
  type AvatarConfig,
  type OccupantInfo,
  type ServerMessage,
  type WireSession,
} from "../../../src/lib/room/protocol";
import { privateRoomExists, verifyToken, type AuthEnv } from "./auth";

export type Env = AuthEnv & {
  ROOM: DurableObjectNamespace;
};

/** Per-socket state, survives hibernation via serializeAttachment. */
type Attachment = {
  userId: string;
  handle: string;
  seatId: number;
  /** ms epoch of the last message from this socket (ghost sweep). */
  lastSeen: number;
  session: WireSession | null;
  avatarConfig: AvatarConfig;
};

const GHOST_TIMEOUT_MS = 90_000;
const SWEEP_INTERVAL_MS = 60_000;

/**
 * One Durable Object per room: seat registry + presence + timer relay.
 * Uses the WebSocket hibernation API, so an idle room costs nothing; all
 * state lives in socket attachments and is rebuilt on wake.
 */
export class RoomDO extends DurableObject<Env> {
  /** Join attempts per user in the last minute (resets on hibernation —
   * fine, it only needs to blunt bursts). */
  private joinAttempts = new Map<string, number[]>();

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426 });
    }

    const url = new URL(request.url);
    const token = url.searchParams.get("token");
    const user = await verifyToken(this.env, token);
    if (!user) {
      return new Response("unauthorized", { status: 401 });
    }

    // Private rooms must exist in the database before anyone may sit down.
    const roomId = url.pathname.match(/^\/rooms\/([^/]+)\/ws$/)?.[1] ?? "";
    if (roomId.startsWith("private:")) {
      const exists = await privateRoomExists(
        this.env,
        token!,
        roomId.slice("private:".length),
      );
      if (!exists) {
        return new Response("no such room", { status: 404 });
      }
    }

    // Join rate limit: reconnect storms are fine, hammering is not.
    const now = Date.now();
    const attempts = (this.joinAttempts.get(user.id) ?? []).filter(
      (t) => now - t < 60_000,
    );
    if (attempts.length >= 10) {
      return new Response("too many join attempts", { status: 429 });
    }
    attempts.push(now);
    this.joinAttempts.set(user.id, attempts);

    // One presence per player: a second tab replaces the first.
    for (const ws of this.ctx.getWebSockets(user.id)) {
      ws.close(4000, "replaced by a newer connection");
    }

    const occupied = this.liveAttachments().map((a) => a.seatId);
    const seatId = assignSeat(occupied, ROOM_CAPACITY);
    if (seatId === null) {
      // Complete the upgrade, deliver a typed error, then close.
      const pair = new WebSocketPair();
      const server = pair[1];
      server.accept();
      server.send(JSON.stringify({ type: "error", code: "full" }));
      server.close(4001, "room full");
      return new Response(null, { status: 101, webSocket: pair[0] });
    }

    const pair = new WebSocketPair();
    const server = pair[1];
    this.ctx.acceptWebSocket(server, [user.id]);
    const attachment: Attachment = {
      userId: user.id,
      handle: user.handle,
      seatId,
      lastSeen: Date.now(),
      session: null,
      avatarConfig: user.avatarConfig,
    };
    server.serializeAttachment(attachment);

    server.send(
      JSON.stringify({
        type: "welcome",
        seatId,
        roster: this.roster(),
      } satisfies ServerMessage),
    );
    this.broadcastRoster(server);
    await this.ensureSweep();

    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  override async webSocketMessage(
    ws: WebSocket,
    message: string | ArrayBuffer,
  ): Promise<void> {
    const attachment = ws.deserializeAttachment() as Attachment | null;
    if (!attachment) return;

    attachment.lastSeen = Date.now();
    const msg = parseClientMessage(message);

    if (msg?.type === "ping") {
      ws.serializeAttachment(attachment);
      ws.send(JSON.stringify({ type: "pong" } satisfies ServerMessage));
      return;
    }

    if (msg?.type === "timer") {
      attachment.session = msg.session;
      ws.serializeAttachment(attachment);
      this.broadcastRoster();
      return;
    }

    if (msg?.type === "avatar") {
      attachment.avatarConfig = msg.config;
      ws.serializeAttachment(attachment);
      this.broadcastRoster();
      return;
    }

    // Unknown message: still counts as liveness, otherwise ignored.
    ws.serializeAttachment(attachment);
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    this.broadcastRoster(ws);
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    try {
      ws.close(1011, "socket error");
    } catch {
      // already closed
    }
    this.broadcastRoster(ws);
  }

  /** Ghost sweep: close sockets that have said nothing for too long. */
  override async alarm(): Promise<void> {
    const now = Date.now();
    let closedAny = false;
    for (const ws of this.ctx.getWebSockets()) {
      const attachment = ws.deserializeAttachment() as Attachment | null;
      if (!attachment || now - attachment.lastSeen > GHOST_TIMEOUT_MS) {
        try {
          ws.close(4002, "ghost timeout");
        } catch {
          // already closed
        }
        closedAny = true;
      }
    }
    if (closedAny) this.broadcastRoster();
    if (this.liveAttachments().length > 0) {
      await this.ctx.storage.setAlarm(Date.now() + SWEEP_INTERVAL_MS);
    }
  }

  private async ensureSweep(): Promise<void> {
    const existing = await this.ctx.storage.getAlarm();
    if (existing === null) {
      await this.ctx.storage.setAlarm(Date.now() + SWEEP_INTERVAL_MS);
    }
  }

  private liveAttachments(exclude?: WebSocket): Attachment[] {
    const attachments: Attachment[] = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      if (ws.readyState !== WebSocket.OPEN) continue;
      const attachment = ws.deserializeAttachment() as Attachment | null;
      if (attachment) attachments.push(attachment);
    }
    return attachments;
  }

  private roster(exclude?: WebSocket): OccupantInfo[] {
    return this.liveAttachments(exclude)
      .map((a) => ({
        seatId: a.seatId,
        userId: a.userId,
        handle: a.handle,
        session: a.session,
        avatarConfig: a.avatarConfig ?? {},
      }))
      .sort((a, b) => a.seatId - b.seatId);
  }

  private broadcastRoster(exclude?: WebSocket): void {
    const payload = JSON.stringify({
      type: "roster",
      roster: this.roster(exclude),
    } satisfies ServerMessage);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      if (ws.readyState !== WebSocket.OPEN) continue;
      try {
        ws.send(payload);
      } catch {
        // socket died mid-send; the sweep will collect it
      }
    }
  }
}
