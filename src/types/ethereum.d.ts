
interface Window {
  ethereum?: {
    isMetaMask?: boolean;
    isTrust?: boolean;
    isRabby?: boolean;
    request: (args: { method: string; params?: any[] }) => Promise<any>;
    on: (event: string, listener: (...args: any[]) => void) => void;
    removeListener: (event: string, listener: (...args: any[]) => void) => void;
    send: (method: string, params?: any[]) => Promise<any>;
  };
}
