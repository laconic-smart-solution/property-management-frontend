import type { ComponentType } from "react";
import StatCard from "./StatCard";
import BarChartMini from "./BarChartMini";
import LineChartMini from "./LineChartMini";
import BookingVolumeChart from "./BookingVolumeChart";
import RevenueTrendChart from "./RevenueTrendChart";
import RequestTrendChart from "./RequestTrendChart";
import OccupancyTrendChart from "./OccupancyTrendChart";
import SignupTrendChart from "./SignupTrendChart";
import DonutChart from "./DonutChart";
import InvoiceStatusDonut from "./InvoiceStatusDonut";
import UnitStatusDonut from "./UnitStatusDonut";
import OfferStatusDonut from "./OfferStatusDonut";
import RoleSplitDonut from "./RoleSplitDonut";
import PolarAreaChart from "./PolarAreaChart";
import RadarChart from "./RadarChart";
import Gauge from "./Gauge";
import RenewalRateGauge from "./RenewalRateGauge";
import OccupancyRateGauge from "./OccupancyRateGauge";
import RankedBarList from "./RankedBarList";
import DataTable from "./DataTable";
import BookingTable from "./BookingTable";
import InvoiceTable from "./InvoiceTable";
import ContractTable from "./ContractTable";
import RentalContractTable from "./RentalContractTable";
import ServiceOfferTable from "./ServiceOfferTable";
import MaintenanceRequestTable from "./MaintenanceRequestTable";
import PeopleTable from "./PeopleTable";
import ListWidget from "./ListWidget";
import CalendarWidget from "./CalendarWidget";
import ContractCalendarWidget from "./ContractCalendarWidget";
import BillingCalendarWidget from "./BillingCalendarWidget";
import HeatmapWidget from "./HeatmapWidget";
import PropertyHierarchyTable from "./PropertyHierarchyTable";
import AlertFeed from "./AlertFeed";
import QuickActionsBar from "./QuickActionsBar";
import QuickActionButton from "./QuickActionButton";
import CustomerSnapshotGroup from "./CustomerSnapshotGroup";
import RoomAvailabilityDisplay from "./RoomAvailabilityDisplay";
import { ITEM_BY_TYPE } from "../catalog/itemCatalog";
import type { CardVariantKey, WidgetType } from "../catalog/card-variants";

import { useWidgetsCards } from "../../shared/queries/widgets-cards.query";

// Keyed dynamic dispatch across genuinely different prop shapes per widget —
// `any` here is the pragmatic escape hatch; each concrete component above
// still has its own precisely-typed `data` prop. Only StatCard/Gauge use
// `icon`/`accent`; the rest just ignore the extra props.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COMPONENTS: Record<WidgetType, ComponentType<any>> = {
  StatCard,
  BarChartMini,
  LineChartMini,
  BookingVolumeChart,
  RevenueTrendChart,
  RequestTrendChart,
  OccupancyTrendChart,
  SignupTrendChart,
  DonutChart,
  InvoiceStatusDonut,
  UnitStatusDonut,
  OfferStatusDonut,
  RoleSplitDonut,
  PolarAreaChart,
  RadarChart,
  Gauge,
  RenewalRateGauge,
  OccupancyRateGauge,
  RankedBarList,
  DataTable,
  BookingTable,
  InvoiceTable,
  ContractTable,
  RentalContractTable,
  ServiceOfferTable,
  MaintenanceRequestTable,
  PeopleTable,
  ListWidget,
  CalendarWidget,
  ContractCalendarWidget,
  BillingCalendarWidget,
  HeatmapWidget,
  PropertyHierarchyTable,
  AlertFeed,
  QuickActionsBar,
  QuickActionButton,
  CustomerSnapshotGroup,
  RoomAvailabilityDisplay,
};

export default function WidgetRenderer({ itemType, variant }: { itemType: string; variant?: CardVariantKey }) {
  const item = ITEM_BY_TYPE[itemType];
  const { data: liveCards } = useWidgetsCards();

  if (!item) return <div className="p-3 text-xs text-destructive">Unknown item: {itemType}</div>;
  const Component = COMPONENTS[item.widget];

  // Resolve live card from /api/v1/widgets/cards if authorized and available
  const liveCard = liveCards?.find(
    (c) =>
      c.permission === `widget.${itemType}` ||
      c.permission === itemType ||
      c.permission === `dashboard.${itemType}`,
  );
  const data = liveCard?.data ?? {};

  return <Component label={item.label} data={data} icon={item.icon} accent={item.accent} variant={variant} route={item.route} />;
}
