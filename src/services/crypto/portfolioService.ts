
// Assuming this function doesn't exist yet, adding it:
export const saveStakingPositions = (positions: any[]) => {
  try {
    localStorage.setItem('stakingPositions', JSON.stringify(positions));
  } catch (error) {
    console.error("Error saving staking positions:", error);
  }
};
