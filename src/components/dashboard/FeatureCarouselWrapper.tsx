
import React from 'react';
import { FeatureCarousel as OriginalFeatureCarousel } from './FeatureCarousel';

interface FeatureCarouselProps {
  onShowInsurance?: () => void;
}

export const FeatureCarousel = ({ onShowInsurance }: FeatureCarouselProps) => {
  // This component wraps the original FeatureCarousel to add insurance functionality
  // We'll use event bubbling to detect clicks on insurance-related elements
  
  const handleCarouselClick = (e: React.MouseEvent) => {
    // Find if the click is on an insurance-related element by checking text content
    const target = e.target as HTMLElement;
    
    // Check if the clicked element or its parents have insurance-related text
    const isInsuranceClick = findInsuranceElement(target);
    
    if (isInsuranceClick && onShowInsurance) {
      e.preventDefault();
      e.stopPropagation();
      onShowInsurance();
      return;
    }
  };
  
  // Helper function to check if an element or its parents have insurance-related content
  const findInsuranceElement = (element: HTMLElement | null): boolean => {
    if (!element) return false;
    
    // Check specifically for the Insurance feature title
    const text = element.innerText?.toLowerCase() || '';
    if (text === 'insurance 🔰' || text === 'insurance') {
      return true;
    }
    
    // Check for insurance-related parent elements (but limit depth to avoid excessive traversal)
    if (element.parentElement && element !== element.parentElement) {
      return findInsuranceElement(element.parentElement);
    }
    
    return false;
  };
  
  return (
    <div onClick={handleCarouselClick}>
      <OriginalFeatureCarousel />
    </div>
  );
};
