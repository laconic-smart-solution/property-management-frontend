import StatCard from "./StatCard";
import BarChartMini from "./BarChartMini";
import DonutChart from "./DonutChart";
import Gauge from "./Gauge";
import RankedBarList from "./RankedBarList";
import DataTable from "./DataTable";
import ListWidget from "./ListWidget";
import CalendarWidget from "./CalendarWidget";
import HeatmapWidget from "./HeatmapWidget";
import PropertyTree from "./PropertyTree";
import AlertFeed from "./AlertFeed";
import QuickActionsBar from "./QuickActionsBar";
import { ITEM_BY_TYPE } from "../catalog/itemCatalog";
import { MOCK_DATA } from "../mock/mockData";

const COMPONENTS = {
  StatCard,
  BarChartMini,
  DonutChart,
  Gauge,
  RankedBarList,
  DataTable,
  ListWidget,
  CalendarWidget,
  HeatmapWidget,
  PropertyTree,
  AlertFeed,
  QuickActionsBar,
};

export default function WidgetRenderer({ itemType }) {
  const item = ITEM_BY_TYPE[itemType];
  if (!item) return <div className="widget-missing">Unknown item: {itemType}</div>;
  const Component = COMPONENTS[item.widget];
  const data = MOCK_DATA[itemType] ?? {};
  return <Component label={item.label} data={data} />;
}
