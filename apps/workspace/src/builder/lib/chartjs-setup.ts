import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PieController,
  PointElement,
  PolarAreaController,
  RadialLinearScale,
  Tooltip,
} from "chart.js";

// Registered once, side-effect import from every chart widget — Chart.js
// tree-shakes unused controllers/scales, so each chart type needs its
// pieces registered before first render.
ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  PieController,
  DoughnutController,
  PolarAreaController,
  Filler,
  Tooltip,
  Legend,
);

