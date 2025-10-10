export interface Transaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  timeStamp: string;
  isError: string;
  gasUsed: string;
  gasPrice: string;
}

const API_KEYS: { [key: string]: string } = {
  mainnet: "YourEtherscanAPIKey", // Replace with actual API key
  sepolia: "YourEtherscanAPIKey",
  bsc: "YourBscscanAPIKey",
  polygon: "YourPolygonscanAPIKey",
};

const API_ENDPOINTS: { [key: string]: string } = {
  mainnet: "https://api.etherscan.io/api",
  sepolia: "https://api-sepolia.etherscan.io/api",
  bsc: "https://api.bscscan.com/api",
  bscTestnet: "https://api-testnet.bscscan.com/api",
  polygon: "https://api.polygonscan.com/api",
};

export class EtherscanService {
  static async getTransactionHistory(
    address: string,
    networkKey: string,
    page: number = 1,
    offset: number = 20
  ): Promise<Transaction[]> {
    const endpoint = API_ENDPOINTS[networkKey];
    const apiKey = API_KEYS[networkKey];

    if (!endpoint) {
      throw new Error(`No Etherscan endpoint configured for network: ${networkKey}`);
    }

    try {
      const url = `${endpoint}?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=${page}&offset=${offset}&sort=desc&apikey=${apiKey || ""}`;
      
      const response = await fetch(url);
      const data = await response.json();

      if (data.status === "1" && Array.isArray(data.result)) {
        return data.result;
      }

      // If no API key or rate limited, return empty array
      return [];
    } catch (error) {
      console.error("Error fetching transaction history:", error);
      throw new Error("Failed to fetch transaction history");
    }
  }

  static async getTokenTransfers(
    address: string,
    networkKey: string,
    contractAddress?: string
  ): Promise<Transaction[]> {
    const endpoint = API_ENDPOINTS[networkKey];
    const apiKey = API_KEYS[networkKey];

    if (!endpoint) {
      throw new Error(`No Etherscan endpoint configured for network: ${networkKey}`);
    }

    try {
      let url = `${endpoint}?module=account&action=tokentx&address=${address}&startblock=0&endblock=99999999&sort=desc&apikey=${apiKey || ""}`;
      
      if (contractAddress) {
        url += `&contractaddress=${contractAddress}`;
      }

      const response = await fetch(url);
      const data = await response.json();

      if (data.status === "1" && Array.isArray(data.result)) {
        return data.result;
      }

      return [];
    } catch (error) {
      console.error("Error fetching token transfers:", error);
      throw new Error("Failed to fetch token transfers");
    }
  }
}
