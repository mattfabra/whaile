
import React from 'react';
import { FeatureCarousel as OriginalFeatureCarousel } from './FeatureCarousel';

interface FeatureCarouselProps {
  onShowInsurance?: () => void;
}

export const FeatureCarousel = ({ onShowInsurance }: FeatureCarouselProps) => {
  // Since we've removed insurance functionality, this wrapper is simpler now
  return <OriginalFeatureCarousel />;
};
