import { getAuth } from "../../../../server/authority";

const handler = (request: Request) => getAuth().authority.handler(request);

export { handler as GET, handler as POST };
