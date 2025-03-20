
import { Line } from "recharts";

// Simple component to work around the undeclared ReferenceLine in earlier code
const ReferenceLine = ({ y, stroke, strokeDasharray }) => {
  return <Line type="monotone" dataKey="none" stroke={stroke} strokeDasharray={strokeDasharray} />
};

export default ReferenceLine;
