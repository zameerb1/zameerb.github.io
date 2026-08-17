import { RoomDO, type Env } from "./room-do";

export { RoomDO };

/**
 * Router: ws(s)://host/rooms/<roomId>/ws?token=<supabase access token>
 * Each roomId maps to its own Durable Object instance.
 */
const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      return new Response("deepwell room server", { status: 200 });
    }

    const match = url.pathname.match(/^\/rooms\/([a-z0-9:_-]{1,64})\/ws$/);
    if (match) {
      const roomId = match[1]!;
      const id = env.ROOM.idFromName(roomId);
      return env.ROOM.get(id).fetch(request);
    }

    return new Response("not found", { status: 404 });
  },
};

export default worker;
