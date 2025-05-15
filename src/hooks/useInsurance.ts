
// This is a temporary placeholder hook for useInsurance until we reimplement insurance features

interface InsurancePosition {
  id: string;
  type: string;
  coverageAmount: number;
  premium: number;
  duration: string;
  status: string;
  startDate: string;
  endDate: string;
  yield?: number;
}

export function useInsurance() {
  // Return empty data that matches the expected interfaces
  return {
    insurancePositions: [] as InsurancePosition[],
    loading: false,
    error: null,
    renewInsurancePosition: async (id: string) => true,
    withdrawFromP2PPool: async (id: string) => true,
    totals: {
      totalLent: 0,
      totalBorrowed: 0
    },
    lendingPositions: [],
    borrowingPositions: []
  };
}
