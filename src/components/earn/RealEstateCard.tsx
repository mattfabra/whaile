import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendingUp, Building2, MapPin, Loader2 } from 'lucide-react';
import { useRealTProperties, RealTProperty } from '@/hooks/useRealTProperties';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { RealEstateInvestModal } from './RealEstateInvestModal';

export const RealEstateCard = () => {
  const { properties, isLoading, error } = useRealTProperties();
  const { rate } = useUsdBrlRate();
  const [selectedProperty, setSelectedProperty] = useState<RealTProperty | null>(null);

  const formatBrl = (v: number) =>
    v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <>
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Imóveis nos Estados Unidos
          </h4>
          <Badge className="bg-green-500/15 text-green-600 border-green-500/30 hover:bg-green-500/20">
            <TrendingUp className="h-3 w-3 mr-1" />Ativo
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground">
          Invista em frações de imóveis reais nos Estados Unidos e receba aluguel em dólar todo dia. A partir de $10 USDC.
        </p>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-muted-foreground">Perfil:</span> <span className="font-medium">Moderado</span></div>
          <div><span className="text-muted-foreground">Rendimento:</span> <span className="font-medium text-primary">~9-12% a.a.</span></div>
          <div><span className="text-muted-foreground">Frequência:</span> <span className="font-medium">Diária</span></div>
          <div><span className="text-muted-foreground">Investimento mínimo:</span> <span className="font-medium">$10 USDC</span></div>
        </div>

        {error && (
          <p className="text-xs text-amber-600 bg-amber-500/10 rounded px-2 py-1">{error}</p>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Carregando imóveis...</span>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Imóveis disponíveis
            </p>
            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {properties.map((property) => (
                <div
                  key={property.id}
                  className="flex gap-3 rounded-lg border bg-muted/30 p-3 hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => setSelectedProperty(property)}
                >
                  <img
                    src={property.imageUrl}
                    alt={property.name}
                    className="w-20 h-16 rounded-md object-cover shrink-0"
                    loading="lazy"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-sm font-medium truncate">{property.name}</p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{property.location}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-green-600 font-medium">
                        {property.annualYieldPercent.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% a.a.
                      </span>
                      <span className="text-muted-foreground">
                        Fração: ${formatBrl(property.tokenPrice)}
                        {rate && (
                          <span> (~R$ {formatBrl(property.tokenPrice * rate)})</span>
                        )}
                      </span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="self-center shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProperty(property);
                    }}
                  >
                    Investir
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <RealEstateInvestModal
        open={!!selectedProperty}
        onOpenChange={(open) => { if (!open) setSelectedProperty(null); }}
        property={selectedProperty}
      />
    </>
  );
};
