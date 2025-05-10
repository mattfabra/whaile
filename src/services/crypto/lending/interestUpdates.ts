
import { loadLendingPositions, saveLendingPositions } from "./storage";
import { calculateAccumulatedInterest } from "./calculations";

// Update interest for all lending positions
export const updateAllLendingInterest = () => {
  const positions = loadLendingPositions();
  
  const updatedPositions = positions.map(position => {
    const interest = calculateAccumulatedInterest(position);
    return { ...position, interest };
  });
  
  saveLendingPositions(updatedPositions);
  
  return updatedPositions;
};
