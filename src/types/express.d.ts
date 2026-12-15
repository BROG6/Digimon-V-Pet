declare module 'express' {
  import type { IncomingMessage, ServerResponse } from 'http';

  export interface Request extends IncomingMessage {
    method: string;
    body: any;
    query: Record<string, any>;
    params: Record<string, string>;
    originalUrl: string;
  }

  export interface Response extends ServerResponse {
    setHeader(name: string, value: string | number | readonly string[]): this;
    set(fields: Record<string, string>): this;
    status(code: number): this;
    sendStatus(code: number): any;
    json(body?: any): any;
    send(body?: any): any;
    sendFile(path: string): any;
    redirect(url: string): any;
  }

  export type NextFunction = (err?: any) => void;
  export type RequestHandler = (req: Request, res: Response, next: NextFunction) => any;
  export type MiddlewareHandler =
    | RequestHandler
    | ((req: IncomingMessage, res: ServerResponse, next?: any) => any);

  export interface Express {
    (req: IncomingMessage, res: ServerResponse): void;
    use(handler: MiddlewareHandler): this;
    use(path: string, handler: MiddlewareHandler): this;
    get(path: string, handler: RequestHandler): this;
    post(path: string, handler: RequestHandler): this;
  }

  function express(): Express;
  namespace express {
    function json(options?: { limit?: string | number }): RequestHandler;
    function static(root: string): RequestHandler;
  }

  export default express;
}
