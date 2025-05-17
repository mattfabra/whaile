
import React from 'react';
import { FeatureCarousel as OriginalFeatureCarousel, FeatureCarouselProps } from './FeatureCarousel';

export const FeatureCarousel = (props: FeatureCarouselProps) => {
  return <OriginalFeatureCarousel {...props} />;
};
