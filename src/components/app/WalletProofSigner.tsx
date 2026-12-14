/**
 * Registra como assinar uma mensagem de prova de posse com a carteira ativa:
 * carteira Privy (embutida ou externa conectada pelo Privy) ou, como alternativa,
 * a extensão/app da Phantom. Não renderiza nada e não assina nada sozinho.
 */
import React, { useEffect, useRef } from "react";
import { useWallets, useSignMessage } from "@privy-io/react-auth/solana";
import { registerWalletMessageSigner } from "@/lib/wallet/walletProof";

type InjectedSolana = {
  signMessage?: (message: Uint8Array, display?: string) => Promise<{ signature: Uint8Array } | Uint8Array>;
};

function injectedProvider(): InjectedSolana | null {
  const w = window as unknown as {
    phantom?: { solana?: InjectedSolana };
    solana?: InjectedSolana;
  };
  return w.phantom?.solana ?? w.solana ?? null;
}

const WalletProofSignerInner = () => {
  const { wallets } = useWallets();
  const { signMessage } = useSignMessage();

  // Refs: o signer registrado sempre enxerga a lista mais recente sem recriar o registro.
  const walletsRef = useRef(wallets);
  const signRef = useRef(signMessage);
  walletsRef.current = wallets;
  signRef.current = signMessage;

  useEffect(() => {
    registerWalletMessageSigner(async (address, message) => {
      const privyWallet = (walletsRef.current ?? []).find((w) => w.address === address);
      if (privyWallet) {
        const { signature } = await signRef.current({ message, wallet: privyWallet });
        return signature;
      }

      const provider = injectedProvider();
      if (provider?.signMessage) {
        const result = await provider.signMessage(message, "utf8");
        return result instanceof Uint8Array ? result : result.signature;
      }

      throw new Error("Nenhuma carteira disponível para assinar a mensagem.");
    });
    return () => registerWalletMessageSigner(null);
  }, []);

  return null;
};

/** Falha silenciosa: um erro aqui nunca pode derrubar o app (a prova só é usada no modo estrito). */
class SilentBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("[WalletProofSigner] indisponível:", error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export const WalletProofSigner = () => (
  <SilentBoundary>
    <WalletProofSignerInner />
  </SilentBoundary>
);
