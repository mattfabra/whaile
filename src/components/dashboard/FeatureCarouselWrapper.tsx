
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
    
    // Check text content for insurance-related terms only
    // Make sure we're only matching exactly "Insurance" or "insurance"
    const text = element.innerText?.toLowerCase() || '';
    if (text === 'insurance 🔰' || text === 'insurance') {
      return true;
    }
    
    // Check if there's an href attribute with insurance-related paths
    const href = element.getAttribute('href');
    if (href && (
      href.includes('/insurance') && 
      !href.includes('/blockchain-insurance') && 
      !href.includes('/p2p-insurance')
    )) {
      return true;
    }
    
    // Check parent element recursively (but limit depth to avoid excessive traversal)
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
