type Level = 'info' | 'warn' | 'error' | 'debug';

export class Logger {
  constructor(private readonly scope: string) {}

  private write(level: Level, message: string, extra?: unknown): void {
    const stamp = new Date().toISOString();
    const line = `${stamp} [${level.toUpperCase()}] [${this.scope}] ${message}`;
    const output = level === 'error' || level === 'warn' ? console.error : console.log;
    if (extra === undefined) output(line);
    else output(line, extra);
  }

  info(message: string, extra?: unknown): void {
    this.write('info', message, extra);
  }

  warn(message: string, extra?: unknown): void {
    this.write('warn', message, extra);
  }

  error(message: string, extra?: unknown): void {
    this.write('error', message, extra);
  }

  debug(message: string, extra?: unknown): void {
    if (process.env.ARROBOI_DEBUG === '1') this.write('debug', message, extra);
  }

  child(scope: string): Logger {
    return new Logger(`${this.scope}:${scope}`);
  }
}

export const rootLogger = new Logger('arroboi-ingest');
