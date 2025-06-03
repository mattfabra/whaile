
import { getTokenSymbol } from "./utils";

export function processSellCommands(message: string): string | null {
  const sellPattern = /vend[ae][r]?|liquid[ae][r]?|(me\s*desfazer|desfaça).*\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|posição|posicao)/i;
  
  if (sellPattern.test(message)) {
    const matches = message.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
    if (matches) {
      const symbol = getTokenSymbol(matches[1]);
      const amountMatch = message.match(/([0-9,.]+)/);
      const amount = amountMatch ? amountMatch[1].replace(/[,.]/g, '') : "all";
      
      if (amount === "all") {
        return `Tranquilo! Vou vender toda sua posição de ${symbol}. Confirma essa venda? 💰\n\n[ACTION:SELL] symbol=${symbol} amount=all`;
      } else {
        return `Show! Vou vender ${amount} ${symbol} pra você. Bora fazer isso? 💰\n\n[ACTION:SELL] symbol=${symbol} amount=${amount}`;
      }
    }
  }
  return null;
}

export function processSwapCommands(message: string): string | null {
  const swapPattern = /troc[ae][r]?|troque|convert[ae][r]?|converta/i;
  
  if (swapPattern.test(message)) {
    const fromMatches = message.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|usdt|dai)/i);
    const toMatches = message.match(/(?:por|para|em)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple|usdt|dai)/i);
    
    if (fromMatches && toMatches) {
      const fromAmount = fromMatches[1];
      const fromSymbol = getTokenSymbol(fromMatches[2]);
      const toSymbol = getTokenSymbol(toMatches[1]);
      
      return `Show! Você quer trocar ${fromAmount} ${fromSymbol} por ${toSymbol}. Bora fazer essa troca? 🔄\n\n[ACTION:SWAP] fromSymbol=${fromSymbol} fromAmount=${fromAmount} toSymbol=${toSymbol}`;
    } else if (toMatches) {
      const toSymbol = getTokenSymbol(toMatches[1]);
      return `Legal! Entendi que você quer ${toSymbol}. Mas me fala: qual moeda e quanto você quer trocar?`;
    } else {
      return "Opa! Quais moedas você quer trocar e em qual quantidade?";
    }
  }
  return null;
}

export function processStakingCommands(message: string): string | null {
  if (/stak[e]?|staking|rendimento|aplicar|coloca[r]?.*\s*(em|na).*\s*(staking|rendimento|aplicação)/i.test(message)) {
    const matches = message.match(/([0-9,.]+)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
    if (matches) {
      const amount = matches[1].replace(/[,.]/g, '');
      const symbol = getTokenSymbol(matches[2]);
      return `Massa! Vou colocar ${amount} ${symbol} em staking pra você. Vai render uma graninha! Bora? 📈\n\n[ACTION:STAKE] symbol=${symbol} amount=${amount}`;
    } else {
      return "Show! Qual moeda e quanto você quer colocar em staking?";
    }
  }
  return null;
}

export function processWithdrawStaking(message: string): string | null {
  if (/(?:tir(?:e|ar)|sac(?:ar|ue)|retirar|resgatar).*\s*(?:de|do|da)\s*staking/i.test(message)) {
    const matches = message.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
    if (matches) {
      const amount = matches[1];
      const symbol = getTokenSymbol(matches[2]);
      return `Tranquilo! Vou sacar ${amount} ${symbol} do staking pra você. Bora fazer? 💸\n\n[ACTION:WITHDRAW_STAKE] symbol=${symbol} amount=${amount}`;
    } else {
      return "Beleza! Qual moeda e quanto você quer tirar do staking?";
    }
  }
  return null;
}

export function processPortfolioViewing(message: string): string | null {
  if (/(?:mostr[ae]|exib[ae]|qual|como está|veja|me mostra).*\s*(?:meu|o meu|o|a minha)\s*(?:portfolio|portfólio|carteira|saldo|posição|posicao|balance)/i.test(message)) {
    return "Opa! Vou mostrar como tá sua carteira agora. Só um instante... 📊\n\n[ACTION:SHOW_PORTFOLIO]";
  }
  return null;
}

export function processBalanceCheck(message: string): string | null {
  if (/quanto\s*(?:eu)?\s*tenho\s*(?:em|de)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i.test(message)) {
    const matches = message.match(/(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
    if (matches) {
      const symbol = getTokenSymbol(matches[1]);
      return `Show! Deixa eu verificar quanto você tem de ${symbol}... 🔍\n\n[ACTION:CHECK_BALANCE] symbol=${symbol}`;
    }
  }
  return null;
}

export function processTransferCommands(message: string): string | null {
  if (/envi[ae][r]?|transfer[ae][r]?|mand[ae][r]?/i.test(message)) {
    const amountMatch = message.match(/([0-9]+(?:\.[0-9]+)?)\s*(btc|bitcoin|eth|ethereum|sol|solana|avax|avalanche|ada|cardano|matic|polygon|dot|polkadot|link|chainlink|xrp|ripple)/i);
    const addressMatch = message.match(/(0x[a-fA-F0-9]{40}|bc1[a-zA-Z0-9]{39,59})/i);
    
    if (amountMatch && addressMatch) {
      const amount = amountMatch[1];
      const symbol = getTokenSymbol(amountMatch[2]);
      const toAddress = addressMatch[1];
      
      // Determinar rede baseado no símbolo
      let network = "";
      if (symbol === "BTC") network = "Bitcoin";
      else if (symbol === "ETH") network = "Ethereum";
      else if (symbol === "SOL") network = "Solana";
      else if (symbol === "AVAX") network = "Avalanche";
      else if (symbol === "ADA") network = "Cardano";
      else if (symbol === "MATIC") network = "Polygon";
      else network = "Ethereum";
      
      return `Opa! Você quer mandar ${amount} ${symbol} pro endereço ${toAddress}. Lembrando que essa operação não tem volta, hein! Confirma? ⚠️\n\n[ACTION:TRANSFER] symbol=${symbol} amount=${amount} toAddress=${toAddress} network=${network}`;
    } else if (amountMatch) {
      const amount = amountMatch[1];
      const symbol = getTokenSymbol(amountMatch[2]);
      return `Beleza! Pra qual endereço você quer enviar ${amount} ${symbol}?`;
    } else {
      return "Show! Me fala: quanto e qual moeda você quer transferir, e pra qual endereço?";
    }
  }
  return null;
}
