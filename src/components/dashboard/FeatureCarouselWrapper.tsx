
import React from 'react';
import { FeatureCarousel as OriginalFeatureCarousel } from './FeatureCarousel';

interface FeatureCarouselProps {
  onShowInsurance?: () => void;
}

export const FeatureCarousel = (props: FeatureCarouselProps) => {
  return <OriginalFeatureCarousel {...props} />;
};
