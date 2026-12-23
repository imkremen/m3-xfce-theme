// The little of gjs that gjs.ts uses.
declare module 'gi://GLib?version=2.0' {
  const GLib: {
    mkdir_with_parents(path: string, mode: number): number;
    file_get_contents(path: string): [boolean, Uint8Array];
    path_get_dirname(path: string): string;
    file_set_contents(path: string, data: string | Uint8Array): boolean;
    getenv(name: string): string | null;
    IOStatus: { NORMAL: number };
    IOChannel: { unix_new(fd: number): { set_encoding(encoding: null): number; read_line(): [status: number, line: string | null, length: number, end: number] } };
  };
  export default GLib;
}
declare module 'gi://GdkPixbuf?version=2.0' {
  interface Loader {
    connect(signal: 'size-prepared', handler: (loader: unknown, width: number, height: number) => void): number;
    set_size(width: number, height: number): void;
    write(data: Uint8Array): boolean;
    close(): boolean;
    get_pixbuf(): { save_to_bufferv(type: string, keys: string[], values: string[]): [boolean, Uint8Array] };
  }
  const GdkPixbuf: { PixbufLoader: { new_with_type(type: string): Loader } };
  export default GdkPixbuf;
}
declare module 'system' {
  const System: { programArgs: string[]; exit(code: number): never };
  export default System;
}
declare function printerr(text: string): void;
declare function print(text: string): void;
