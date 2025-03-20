
import { Line, ReferenceLine as RechartReferenceLine } from "recharts";

// Simple component to work around the undeclared ReferenceLine in earlier code
const ReferenceLine = ({ y, stroke, strokeDasharray }) => {
  return <RechartReferenceLine y={y} stroke={stroke} strokeDasharray={strokeDasharray} />;
};

export default ReferenceLine;
