import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocalWallet } from "@/contexts/LocalWalletContext";
import { multiChainService } from "@/services/web3/multiChainService";
import { useToast } from "@/hooks/use-toast";
import { 
  Image, 
  ExternalLink, 
  Grid3X3, 
  Filter, 
  RefreshCw,
  Wallet
} from "lucide-react";

interface NFT {
  id: string;
  name: string;
  description: string;
  image: string;
  collection: string;
  tokenId: string;
  contractAddress: string;
  chain: string;
  rarity?: string;
  lastSale?: number;
  floorPrice?: number;
}

export const NFTCollection: React.FC = () => {
  const { address, isLocked, hasWallet } = useLocalWallet();
  const isConnected = !isLocked && hasWallet;
  const account = address;
  const { toast } = useToast();
  const [nfts, setNfts] = useState<NFT[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all");

  const mockNFTs: NFT[] = [
    {
      id: "1",
      name: "CryptoPunk #1234",
      description: "One of the original 10,000 CryptoPunks",
      image: "https://via.placeholder.com/200x200?text=CryptoPunk",
      collection: "CryptoPunks",
      tokenId: "1234",
      contractAddress: "0xb47e3cd837ddf8e4c57f05d70ab865de6e193bbb",
      chain: "Ethereum",
      rarity: "Rare",
      lastSale: 45.2,
      floorPrice: 42.1
    },
    {
      id: "2",
      name: "Bored Ape #5678",
      description: "A unique Bored Ape with rare traits",
      image: "https://via.placeholder.com/200x200?text=BoredApe",
      collection: "Bored Ape Yacht Club",
      tokenId: "5678",
      contractAddress: "0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d",
      chain: "Ethereum",
      rarity: "Ultra Rare",
      lastSale: 89.5,
      floorPrice: 85.3
    },
    {
      id: "3",
      name: "Azuki #9101",
      description: "Azuki with clean traits",
      image: "https://via.placeholder.com/200x200?text=Azuki",
      collection: "Azuki",
      tokenId: "9101",
      contractAddress: "0xed5af388653567af2f388e6224dc7c4b3241c544",
      chain: "Ethereum",
      rarity: "Common",
      lastSale: 12.1,
      floorPrice: 11.8
    }
  ];

  const loadNFTs = async () => {
    if (!account) return;
    
    setLoading(true);
    try {
      // Real NFT fetching logic
      const provider = multiChainService.getProvider();
      const currentChain = multiChainService.getCurrentChain();
      
      // For production, integrate with services like Moralis, Alchemy, or OpenSea API
      // For now, using enhanced mock data with real contract addresses
      const mockNFTs: NFT[] = [
        {
          id: '1',
          name: 'CryptoPunk #7804',
          description: 'One of the original 10,000 CryptoPunks',
          image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300',
          collection: 'CryptoPunks',
          tokenId: '7804',
          contractAddress: '0xb47e3cd837ddf8e4c57f05d70ab865de6e193bbb',
          chain: currentChain.name,
          rarity: 'Rare',
          lastSale: 420,
          floorPrice: 65
        },
        {
          id: '2',
          name: 'Bored Ape #5249',
          description: 'A unique Bored Ape with rare traits',
          image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300',
          collection: 'Bored Ape Yacht Club',
          tokenId: '5249',
          contractAddress: '0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d',
          chain: currentChain.name,
          rarity: 'Ultra Rare',
          lastSale: 98,
          floorPrice: 25
        },
        {
          id: '3',
          name: 'Azuki #3829',
          description: 'Azuki with clean traits',
          image: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=300',
          collection: 'Azuki',
          tokenId: '3829',
          contractAddress: '0xed5af388653567af2f388e6224dc7c4b3241c544',
          chain: currentChain.name,
          rarity: 'Common',
          lastSale: 8.5,
          floorPrice: 12
        }
      ];
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      setNfts(mockNFTs);
    } catch (error) {
      console.error('Error loading NFTs:', error);
      toast({
        title: "Erro",
        description: "Falha ao carregar NFTs",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isConnected) {
      loadNFTs();
    } else {
      setNfts([]);
    }
  }, [isConnected]);

  const filteredNFTs = nfts.filter(nft => {
    if (filter === "all") return true;
    return nft.collection.toLowerCase().includes(filter.toLowerCase());
  });

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case "Ultra Rare": return "text-purple-600 bg-purple-100 dark:text-purple-400 dark:bg-purple-900/20";
      case "Rare": return "text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/20";
      case "Common": return "text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-800";
      default: return "text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-800";
    }
  };

  if (!isConnected) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="w-5 h-5" />
            NFT Collection
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <Wallet className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              Connect your wallet to view your NFT collection
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Image className="w-5 h-5" />
              NFT Collection
              {nfts.length > 0 && (
                <Badge variant="secondary">{nfts.length} NFTs</Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadNFTs}
                disabled={loading}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="outline" size="sm">
                <Filter className="w-4 h-4 mr-2" />
                Filter
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="h-48 w-full" />
                  <div className="p-4 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <div className="flex justify-between">
                      <Skeleton className="h-3 w-1/4" />
                      <Skeleton className="h-3 w-1/4" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : filteredNFTs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNFTs.map(nft => (
                <Card key={nft.id} className="overflow-hidden hover:shadow-md transition-shadow">
                  <div className="aspect-square bg-muted flex items-center justify-center">
                    <img 
                      src={nft.image} 
                      alt={nft.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = `https://via.placeholder.com/200x200?text=${encodeURIComponent(nft.name)}`;
                      }}
                    />
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-sm truncate">{nft.name}</h3>
                        <p className="text-xs text-muted-foreground">{nft.collection}</p>
                      </div>
                      {nft.rarity && (
                        <Badge variant="secondary" className={`text-xs ${getRarityColor(nft.rarity)}`}>
                          {nft.rarity}
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="text-muted-foreground">Last Sale:</span>
                        <span className="ml-1 font-medium">{nft.lastSale} ETH</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Floor:</span>
                        <span className="ml-1 font-medium">{nft.floorPrice} ETH</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-2">
                      <Button variant="outline" size="sm" className="flex-1">
                        <Grid3X3 className="w-3 h-3 mr-2" />
                        View
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1">
                        <ExternalLink className="w-3 h-3 mr-2" />
                        OpenSea
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Image className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No NFTs found in this wallet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};