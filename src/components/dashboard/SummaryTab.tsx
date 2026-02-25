import { FilterBar } from "./FilterBar";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useFilters, monthlyHorizonOptions } from "@/hooks/useFilters";
import { useMemo, useRef } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";

// Line multiplier for different treatment lines
const getLineMultiplier = (line: string): number => {
  switch (line) {
    case "1l":
      return 1.0;
    case "2l":
      return 0.75;
    case "3l":
      return 0.55;
    case "4l+":
      return 0.35;
    default:
      return 1.0; // "all"
  }
};

// Indication multiplier (A=base, B/C scale values for demo purposes)
const getIndicationMultiplier = (indication: string): number => {
  switch (indication) {
    case "indication-b":
      return 0.85;
    case "indication-c":
      return 0.65;
    default:
      return 1.0; // indication-a / all
  }
};

const baseChartData: Record<
  string,
  Record<string, { month: string; budget2026: number; lbe2026: number }[]>
> = {
  "brand-a": {
    "net-revenue": [
      { month: "Jan-25", budget2026: 26, lbe2026: 26 },
      { month: "Feb-25", budget2026: 24, lbe2026: 24 },
      { month: "Mar-25", budget2026: 27, lbe2026: 27 },
      { month: "Apr-25", budget2026: 29, lbe2026: 29 },
      { month: "May-25", budget2026: 30, lbe2026: 28 },
      { month: "Jun-25", budget2026: 30, lbe2026: 28 },
      { month: "Jul-25", budget2026: 34, lbe2026: 32 },
      { month: "Aug-25", budget2026: 33, lbe2026: 31 },
      { month: "Sep-25", budget2026: 35, lbe2026: 33 },
      { month: "Oct-25", budget2026: 36, lbe2026: 36 },
      { month: "Nov-25", budget2026: 31, lbe2026: 32 },
      { month: "Dec-25", budget2026: 36, lbe2026: 37 },
      { month: "Jan-26", budget2026: 37, lbe2026: 39 },
      { month: "Feb-26", budget2026: 38, lbe2026: 40 },
      { month: "Mar-26", budget2026: 39, lbe2026: 41 },
      { month: "Apr-26", budget2026: 39, lbe2026: 41 },
      { month: "May-26", budget2026: 40, lbe2026: 42 },
      { month: "Jun-26", budget2026: 41, lbe2026: 43 },
      { month: "Jul-26", budget2026: 42, lbe2026: 44 },
      { month: "Aug-26", budget2026: 43, lbe2026: 45 },
      { month: "Sep-26", budget2026: 44, lbe2026: 46 },
      { month: "Oct-26", budget2026: 45, lbe2026: 47 },
      { month: "Nov-26", budget2026: 46, lbe2026: 48 },
      { month: "Dec-26", budget2026: 47, lbe2026: 49 },
      { month: "Jan-27", budget2026: 48, lbe2026: 50 },
      { month: "Feb-27", budget2026: 49, lbe2026: 51 },
      { month: "Mar-27", budget2026: 50, lbe2026: 52 },
      { month: "Apr-27", budget2026: 51, lbe2026: 53 },
      { month: "May-27", budget2026: 52, lbe2026: 54 },
      { month: "Jun-27", budget2026: 53, lbe2026: 55 },
      { month: "Jul-27", budget2026: 54, lbe2026: 56 },
      { month: "Aug-27", budget2026: 55, lbe2026: 57 },
      { month: "Sep-27", budget2026: 56, lbe2026: 58 },
      { month: "Oct-27", budget2026: 57, lbe2026: 59 },
      { month: "Nov-27", budget2026: 58, lbe2026: 60 },
      { month: "Dec-27", budget2026: 59, lbe2026: 61 },
    ],
    "market-share": [
      { month: "Jan-25", budget2026: 5, lbe2026: 5 },
      { month: "Feb-25", budget2026: 6, lbe2026: 6 },
      { month: "Mar-25", budget2026: 7, lbe2026: 6 },
      { month: "Apr-25", budget2026: 8, lbe2026: 7 },
      { month: "May-25", budget2026: 9, lbe2026: 8 },
      { month: "Jun-25", budget2026: 10, lbe2026: 9 },
      { month: "Jul-25", budget2026: 11, lbe2026: 10 },
      { month: "Aug-25", budget2026: 12, lbe2026: 11 },
      { month: "Sep-25", budget2026: 13, lbe2026: 12 },
      { month: "Oct-25", budget2026: 14, lbe2026: 13 },
      { month: "Nov-25", budget2026: 15, lbe2026: 14 },
      { month: "Dec-25", budget2026: 16, lbe2026: 15 },
      { month: "Jan-26", budget2026: 17, lbe2026: 16 },
      { month: "Feb-26", budget2026: 18, lbe2026: 17 },
      { month: "Mar-26", budget2026: 19, lbe2026: 18 },
      { month: "Apr-26", budget2026: 20, lbe2026: 19 },
      { month: "May-26", budget2026: 21, lbe2026: 20 },
      { month: "Jun-26", budget2026: 22, lbe2026: 21 },
      { month: "Jul-26", budget2026: 23, lbe2026: 22 },
      { month: "Aug-26", budget2026: 24, lbe2026: 23 },

      { month: "Sep-26", budget2026: 25, lbe2026: 24 },
      { month: "Oct-26", budget2026: 26, lbe2026: 25 },
      { month: "Nov-26", budget2026: 27, lbe2026: 26 },
      { month: "Dec-26", budget2026: 28, lbe2026: 27 },
      { month: "Jan-27", budget2026: 29, lbe2026: 28 },
      { month: "Feb-27", budget2026: 30, lbe2026: 29 },
      { month: "Mar-27", budget2026: 31, lbe2026: 30 },
      { month: "Apr-27", budget2026: 32, lbe2026: 31 },
      { month: "May-27", budget2026: 33, lbe2026: 32 },
      { month: "Jun-27", budget2026: 34, lbe2026: 33 },
      { month: "Jul-27", budget2026: 35, lbe2026: 34 },
      { month: "Aug-27", budget2026: 36, lbe2026: 35 },
      { month: "Sep-27", budget2026: 37, lbe2026: 36 },
      { month: "Oct-27", budget2026: 38, lbe2026: 37 },
      { month: "Nov-27", budget2026: 39, lbe2026: 38 },
      { month: "Dec-27", budget2026: 40, lbe2026: 39 },
    ],
    "compliance": [
      { month: "Jan-25", budget2026: 85, lbe2026: 85 },
      { month: "Feb-25", budget2026: 85, lbe2026: 85 },
      { month: "Mar-25", budget2026: 85, lbe2026: 85 },
      { month: "Apr-25", budget2026: 85, lbe2026: 85 },
      { month: "May-25", budget2026: 85, lbe2026: 85 },
      { month: "Jun-25", budget2026: 85, lbe2026: 85 },
      { month: "Jul-25", budget2026: 85, lbe2026: 85 },
      { month: "Aug-25", budget2026: 85, lbe2026: 85 },
      { month: "Sep-25", budget2026: 85, lbe2026: 85 },
      { month: "Oct-25", budget2026: 85, lbe2026: 85 },
      { month: "Nov-25", budget2026: 85, lbe2026: 85 },
      { month: "Dec-25", budget2026: 85, lbe2026: 85 },
      { month: "Jan-26", budget2026: 85, lbe2026: 85 },
      { month: "Feb-26", budget2026: 85, lbe2026: 85 },
      { month: "Mar-26", budget2026: 85, lbe2026: 85 },
      { month: "Apr-26", budget2026: 85, lbe2026: 85 },
      { month: "May-26", budget2026: 85, lbe2026: 85 },
      { month: "Jun-26", budget2026: 85, lbe2026: 85 },
      { month: "Jul-26", budget2026: 85, lbe2026: 85 },
      { month: "Aug-26", budget2026: 85, lbe2026: 85 },

      { month: "Sep-26", budget2026: 85, lbe2026: 85 },
      { month: "Oct-26", budget2026: 85, lbe2026: 85 },
      { month: "Nov-26", budget2026: 85, lbe2026: 85 },
      { month: "Dec-26", budget2026: 85, lbe2026: 85 },
      { month: "Jan-27", budget2026: 85, lbe2026: 85 },
      { month: "Feb-27", budget2026: 85, lbe2026: 85 },
      { month: "Mar-27", budget2026: 85, lbe2026: 85 },
      { month: "Apr-27", budget2026: 85, lbe2026: 85 },
      { month: "May-27", budget2026: 85, lbe2026: 85 },
      { month: "Jun-27", budget2026: 85, lbe2026: 85 },
      { month: "Jul-27", budget2026: 85, lbe2026: 85 },
      { month: "Aug-27", budget2026: 85, lbe2026: 85 },
      { month: "Sep-27", budget2026: 85, lbe2026: 85 },
      { month: "Oct-27", budget2026: 85, lbe2026: 85 },
      { month: "Nov-27", budget2026: 85, lbe2026: 85 },
      { month: "Dec-27", budget2026: 85, lbe2026: 85 },
    ],
    "dose-month": [
      { month: "Jan-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Feb-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Mar-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Apr-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "May-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Jun-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Jul-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Aug-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Sep-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Oct-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Nov-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Dec-25", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Jan-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Feb-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Mar-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Apr-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "May-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Jun-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Jul-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Aug-26", budget2026: 4.1, lbe2026: 4.1 },

      { month: "Sep-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Oct-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Nov-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Dec-26", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Jan-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Feb-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Mar-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Apr-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "May-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Jun-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Jul-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Aug-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Sep-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Oct-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Nov-27", budget2026: 4.1, lbe2026: 4.1 },
      { month: "Dec-27", budget2026: 4.1, lbe2026: 4.1 },
    ],
    "access-percent": [
      { month: "Jan-25", budget2026: 100, lbe2026: 100 },
      { month: "Feb-25", budget2026: 100, lbe2026: 100 },
      { month: "Mar-25", budget2026: 100, lbe2026: 100 },
      { month: "Apr-25", budget2026: 100, lbe2026: 100 },
      { month: "May-25", budget2026: 100, lbe2026: 100 },
      { month: "Jun-25", budget2026: 100, lbe2026: 100 },
      { month: "Jul-25", budget2026: 100, lbe2026: 100 },
      { month: "Aug-25", budget2026: 100, lbe2026: 100 },
      { month: "Sep-25", budget2026: 100, lbe2026: 100 },
      { month: "Oct-25", budget2026: 100, lbe2026: 100 },
      { month: "Nov-25", budget2026: 100, lbe2026: 100 },
      { month: "Dec-25", budget2026: 100, lbe2026: 100 },
      { month: "Jan-26", budget2026: 100, lbe2026: 100 },
      { month: "Feb-26", budget2026: 100, lbe2026: 100 },
      { month: "Mar-26", budget2026: 100, lbe2026: 100 },
      { month: "Apr-26", budget2026: 100, lbe2026: 100 },
      { month: "May-26", budget2026: 100, lbe2026: 100 },
      { month: "Jun-26", budget2026: 100, lbe2026: 100 },
      { month: "Jul-26", budget2026: 100, lbe2026: 100 },
      { month: "Aug-26", budget2026: 100, lbe2026: 100 },

      { month: "Sep-26", budget2026: 100, lbe2026: 100 },
      { month: "Oct-26", budget2026: 100, lbe2026: 100 },
      { month: "Nov-26", budget2026: 100, lbe2026: 100 },
      { month: "Dec-26", budget2026: 100, lbe2026: 100 },
      { month: "Jan-27", budget2026: 100, lbe2026: 100 },
      { month: "Feb-27", budget2026: 100, lbe2026: 100 },
      { month: "Mar-27", budget2026: 100, lbe2026: 100 },
      { month: "Apr-27", budget2026: 100, lbe2026: 100 },
      { month: "May-27", budget2026: 100, lbe2026: 100 },
      { month: "Jun-27", budget2026: 100, lbe2026: 100 },
      { month: "Jul-27", budget2026: 100, lbe2026: 100 },
      { month: "Aug-27", budget2026: 100, lbe2026: 100 },
      { month: "Sep-27", budget2026: 100, lbe2026: 100 },
      { month: "Oct-27", budget2026: 100, lbe2026: 100 },
      { month: "Nov-27", budget2026: 100, lbe2026: 100 },
      { month: "Dec-27", budget2026: 100, lbe2026: 100 },
    ],
    "wac-price": [
      { month: "Jan-25", budget2026: 2513, lbe2026: 2513 },
      { month: "Feb-25", budget2026: 2513, lbe2026: 2513 },
      { month: "Mar-25", budget2026: 2513, lbe2026: 2513 },
      { month: "Apr-25", budget2026: 2513, lbe2026: 2513 },
      { month: "May-25", budget2026: 2513, lbe2026: 2513 },
      { month: "Jun-25", budget2026: 2513, lbe2026: 2513 },
      { month: "Jul-25", budget2026: 2564, lbe2026: 2564 },
      { month: "Aug-25", budget2026: 2564, lbe2026: 2564 },
      { month: "Sep-25", budget2026: 2564, lbe2026: 2564 },
      { month: "Oct-25", budget2026: 2564, lbe2026: 2564 },
      { month: "Nov-25", budget2026: 2564, lbe2026: 2564 },
      { month: "Dec-25", budget2026: 2564, lbe2026: 2564 },
      { month: "Jan-26", budget2026: 2615, lbe2026: 2615 },
      { month: "Feb-26", budget2026: 2615, lbe2026: 2615 },
      { month: "Mar-26", budget2026: 2615, lbe2026: 2615 },
      { month: "Apr-26", budget2026: 2615, lbe2026: 2615 },
      { month: "May-26", budget2026: 2615, lbe2026: 2615 },
      { month: "Jun-26", budget2026: 2615, lbe2026: 2615 },
      { month: "Jul-26", budget2026: 2667, lbe2026: 2667 },
      { month: "Aug-26", budget2026: 2667, lbe2026: 2667 },

      // continue the same 6-month step pattern (Jan & Jul)
      { month: "Sep-26", budget2026: 2667, lbe2026: 2667 },
      { month: "Oct-26", budget2026: 2667, lbe2026: 2667 },
      { month: "Nov-26", budget2026: 2667, lbe2026: 2667 },
      { month: "Dec-26", budget2026: 2667, lbe2026: 2667 },
      { month: "Jan-27", budget2026: 2718, lbe2026: 2718 },
      { month: "Feb-27", budget2026: 2718, lbe2026: 2718 },
      { month: "Mar-27", budget2026: 2718, lbe2026: 2718 },
      { month: "Apr-27", budget2026: 2718, lbe2026: 2718 },
      { month: "May-27", budget2026: 2718, lbe2026: 2718 },
      { month: "Jun-27", budget2026: 2718, lbe2026: 2718 },
      { month: "Jul-27", budget2026: 2770, lbe2026: 2770 },
      { month: "Aug-27", budget2026: 2770, lbe2026: 2770 },
      { month: "Sep-27", budget2026: 2770, lbe2026: 2770 },
      { month: "Oct-27", budget2026: 2770, lbe2026: 2770 },
      { month: "Nov-27", budget2026: 2770, lbe2026: 2770 },
      { month: "Dec-27", budget2026: 2770, lbe2026: 2770 },
    ],
    "discount": [
      { month: "Jan-25", budget2026: 20, lbe2026: 20 },
      { month: "Feb-25", budget2026: 20, lbe2026: 20 },
      { month: "Mar-25", budget2026: 20, lbe2026: 20 },
      { month: "Apr-25", budget2026: 20, lbe2026: 20 },
      { month: "May-25", budget2026: 20, lbe2026: 20 },
      { month: "Jun-25", budget2026: 20, lbe2026: 20 },
      { month: "Jul-25", budget2026: 19, lbe2026: 20 },
      { month: "Aug-25", budget2026: 19, lbe2026: 20 },
      { month: "Sep-25", budget2026: 19, lbe2026: 20 },
      { month: "Oct-25", budget2026: 19, lbe2026: 20 },
      { month: "Nov-25", budget2026: 19, lbe2026: 20 },
      { month: "Dec-25", budget2026: 19, lbe2026: 20 },
      { month: "Jan-26", budget2026: 20, lbe2026: 21 },
      { month: "Feb-26", budget2026: 20, lbe2026: 21 },
      { month: "Mar-26", budget2026: 20, lbe2026: 21 },
      { month: "Apr-26", budget2026: 20, lbe2026: 21 },
      { month: "May-26", budget2026: 20, lbe2026: 21 },
      { month: "Jun-26", budget2026: 20, lbe2026: 21 },
      { month: "Jul-26", budget2026: 21, lbe2026: 21 },
      { month: "Aug-26", budget2026: 21, lbe2026: 21 },

      { month: "Sep-26", budget2026: 21, lbe2026: 21 },
      { month: "Oct-26", budget2026: 21, lbe2026: 21 },
      { month: "Nov-26", budget2026: 21, lbe2026: 21 },
      { month: "Dec-26", budget2026: 21, lbe2026: 21 },
      { month: "Jan-27", budget2026: 21, lbe2026: 21 },
      { month: "Feb-27", budget2026: 21, lbe2026: 21 },
      { month: "Mar-27", budget2026: 21, lbe2026: 21 },
      { month: "Apr-27", budget2026: 21, lbe2026: 21 },
      { month: "May-27", budget2026: 21, lbe2026: 21 },
      { month: "Jun-27", budget2026: 21, lbe2026: 21 },
      { month: "Jul-27", budget2026: 21, lbe2026: 21 },
      { month: "Aug-27", budget2026: 21, lbe2026: 21 },
      { month: "Sep-27", budget2026: 21, lbe2026: 21 },
      { month: "Oct-27", budget2026: 21, lbe2026: 21 },
      { month: "Nov-27", budget2026: 21, lbe2026: 21 },
      { month: "Dec-27", budget2026: 21, lbe2026: 21 },
    ],
  },

  "brand-b": {
    "net-revenue": [
      { month: "Jan-25", budget2026: 18, lbe2026: 17 },
      { month: "Feb-25", budget2026: 19, lbe2026: 18 },
      { month: "Mar-25", budget2026: 20, lbe2026: 19 },
      { month: "Apr-25", budget2026: 21, lbe2026: 20 },
      { month: "May-25", budget2026: 22, lbe2026: 21 },
      { month: "Jun-25", budget2026: 23, lbe2026: 22 },
      { month: "Jul-25", budget2026: 24, lbe2026: 23 },
      { month: "Aug-25", budget2026: 25, lbe2026: 24 },
      { month: "Sep-25", budget2026: 26, lbe2026: 25 },
      { month: "Oct-25", budget2026: 27, lbe2026: 26 },
      { month: "Nov-25", budget2026: 28, lbe2026: 27 },
      { month: "Dec-25", budget2026: 29, lbe2026: 28 },
      { month: "Jan-26", budget2026: 30, lbe2026: 29 },
      { month: "Feb-26", budget2026: 31, lbe2026: 30 },
      { month: "Mar-26", budget2026: 32, lbe2026: 31 },
      { month: "Apr-26", budget2026: 33, lbe2026: 32 },
      { month: "May-26", budget2026: 34, lbe2026: 33 },
      { month: "Jun-26", budget2026: 35, lbe2026: 34 },
      { month: "Jul-26", budget2026: 36, lbe2026: 35 },
      { month: "Aug-26", budget2026: 37, lbe2026: 36 },

      { month: "Sep-26", budget2026: 38, lbe2026: 37 },
      { month: "Oct-26", budget2026: 39, lbe2026: 38 },
      { month: "Nov-26", budget2026: 40, lbe2026: 39 },
      { month: "Dec-26", budget2026: 41, lbe2026: 40 },
      { month: "Jan-27", budget2026: 42, lbe2026: 41 },
      { month: "Feb-27", budget2026: 43, lbe2026: 42 },
      { month: "Mar-27", budget2026: 44, lbe2026: 43 },
      { month: "Apr-27", budget2026: 45, lbe2026: 44 },
      { month: "May-27", budget2026: 46, lbe2026: 45 },
      { month: "Jun-27", budget2026: 47, lbe2026: 46 },
      { month: "Jul-27", budget2026: 48, lbe2026: 47 },
      { month: "Aug-27", budget2026: 49, lbe2026: 48 },
      { month: "Sep-27", budget2026: 50, lbe2026: 49 },
      { month: "Oct-27", budget2026: 51, lbe2026: 50 },
      { month: "Nov-27", budget2026: 52, lbe2026: 51 },
      { month: "Dec-27", budget2026: 53, lbe2026: 52 },
    ],
    "market-share": [
      { month: "Jan-25", budget2026: 8, lbe2026: 7 },
      { month: "Feb-25", budget2026: 9, lbe2026: 8 },
      { month: "Mar-25", budget2026: 10, lbe2026: 9 },
      { month: "Apr-25", budget2026: 11, lbe2026: 10 },
      { month: "May-25", budget2026: 12, lbe2026: 11 },
      { month: "Jun-25", budget2026: 13, lbe2026: 12 },
      { month: "Jul-25", budget2026: 14, lbe2026: 13 },
      { month: "Aug-25", budget2026: 15, lbe2026: 14 },
      { month: "Sep-25", budget2026: 16, lbe2026: 15 },
      { month: "Oct-25", budget2026: 17, lbe2026: 16 },
      { month: "Nov-25", budget2026: 18, lbe2026: 17 },
      { month: "Dec-25", budget2026: 19, lbe2026: 18 },
      { month: "Jan-26", budget2026: 20, lbe2026: 19 },
      { month: "Feb-26", budget2026: 21, lbe2026: 20 },
      { month: "Mar-26", budget2026: 22, lbe2026: 21 },
      { month: "Apr-26", budget2026: 23, lbe2026: 22 },
      { month: "May-26", budget2026: 24, lbe2026: 23 },
      { month: "Jun-26", budget2026: 25, lbe2026: 24 },
      { month: "Jul-26", budget2026: 26, lbe2026: 25 },
      { month: "Aug-26", budget2026: 27, lbe2026: 26 },

      { month: "Sep-26", budget2026: 28, lbe2026: 27 },
      { month: "Oct-26", budget2026: 29, lbe2026: 28 },
      { month: "Nov-26", budget2026: 30, lbe2026: 29 },
      { month: "Dec-26", budget2026: 31, lbe2026: 30 },
      { month: "Jan-27", budget2026: 32, lbe2026: 31 },
      { month: "Feb-27", budget2026: 33, lbe2026: 32 },
      { month: "Mar-27", budget2026: 34, lbe2026: 33 },
      { month: "Apr-27", budget2026: 35, lbe2026: 34 },
      { month: "May-27", budget2026: 36, lbe2026: 35 },
      { month: "Jun-27", budget2026: 37, lbe2026: 36 },
      { month: "Jul-27", budget2026: 38, lbe2026: 37 },
      { month: "Aug-27", budget2026: 39, lbe2026: 38 },
      { month: "Sep-27", budget2026: 40, lbe2026: 39 },
      { month: "Oct-27", budget2026: 41, lbe2026: 40 },
      { month: "Nov-27", budget2026: 42, lbe2026: 41 },
      { month: "Dec-27", budget2026: 43, lbe2026: 42 },
    ],
  },

  "brand-c": {
    "net-revenue": [
      { month: "Jan-25", budget2026: 45, lbe2026: 44 },
      { month: "Feb-25", budget2026: 46, lbe2026: 45 },
      { month: "Mar-25", budget2026: 47, lbe2026: 46 },
      { month: "Apr-25", budget2026: 48, lbe2026: 47 },
      { month: "May-25", budget2026: 49, lbe2026: 48 },
      { month: "Jun-25", budget2026: 50, lbe2026: 49 },
      { month: "Jul-25", budget2026: 51, lbe2026: 50 },
      { month: "Aug-25", budget2026: 52, lbe2026: 51 },
      { month: "Sep-25", budget2026: 53, lbe2026: 52 },
      { month: "Oct-25", budget2026: 54, lbe2026: 53 },
      { month: "Nov-25", budget2026: 55, lbe2026: 54 },
      { month: "Dec-25", budget2026: 56, lbe2026: 55 },
      { month: "Jan-26", budget2026: 57, lbe2026: 56 },
      { month: "Feb-26", budget2026: 58, lbe2026: 57 },
      { month: "Mar-26", budget2026: 59, lbe2026: 58 },
      { month: "Apr-26", budget2026: 60, lbe2026: 59 },
      { month: "May-26", budget2026: 61, lbe2026: 60 },
      { month: "Jun-26", budget2026: 62, lbe2026: 61 },
      { month: "Jul-26", budget2026: 63, lbe2026: 62 },
      { month: "Aug-26", budget2026: 64, lbe2026: 63 },

      { month: "Sep-26", budget2026: 65, lbe2026: 64 },
      { month: "Oct-26", budget2026: 66, lbe2026: 65 },
      { month: "Nov-26", budget2026: 67, lbe2026: 66 },
      { month: "Dec-26", budget2026: 68, lbe2026: 67 },
      { month: "Jan-27", budget2026: 69, lbe2026: 68 },
      { month: "Feb-27", budget2026: 70, lbe2026: 69 },
      { month: "Mar-27", budget2026: 71, lbe2026: 70 },
      { month: "Apr-27", budget2026: 72, lbe2026: 71 },
      { month: "May-27", budget2026: 73, lbe2026: 72 },
      { month: "Jun-27", budget2026: 74, lbe2026: 73 },
      { month: "Jul-27", budget2026: 75, lbe2026: 74 },
      { month: "Aug-27", budget2026: 76, lbe2026: 75 },
      { month: "Sep-27", budget2026: 77, lbe2026: 76 },
      { month: "Oct-27", budget2026: 78, lbe2026: 77 },
      { month: "Nov-27", budget2026: 79, lbe2026: 78 },
      { month: "Dec-27", budget2026: 80, lbe2026: 79 },
    ],
    "market-share": [
      { month: "Jan-25", budget2026: 12, lbe2026: 11 },
      { month: "Feb-25", budget2026: 13, lbe2026: 12 },
      { month: "Mar-25", budget2026: 14, lbe2026: 13 },
      { month: "Apr-25", budget2026: 15, lbe2026: 14 },
      { month: "May-25", budget2026: 16, lbe2026: 15 },
      { month: "Jun-25", budget2026: 17, lbe2026: 16 },
      { month: "Jul-25", budget2026: 18, lbe2026: 17 },
      { month: "Aug-25", budget2026: 19, lbe2026: 18 },
      { month: "Sep-25", budget2026: 20, lbe2026: 19 },
      { month: "Oct-25", budget2026: 21, lbe2026: 20 },
      { month: "Nov-25", budget2026: 22, lbe2026: 21 },
      { month: "Dec-25", budget2026: 23, lbe2026: 22 },
      { month: "Jan-26", budget2026: 24, lbe2026: 23 },
      { month: "Feb-26", budget2026: 25, lbe2026: 24 },
      { month: "Mar-26", budget2026: 26, lbe2026: 25 },
      { month: "Apr-26", budget2026: 27, lbe2026: 26 },
      { month: "May-26", budget2026: 28, lbe2026: 27 },
      { month: "Jun-26", budget2026: 29, lbe2026: 28 },
      { month: "Jul-26", budget2026: 30, lbe2026: 29 },
      { month: "Aug-26", budget2026: 31, lbe2026: 30 },

      { month: "Sep-26", budget2026: 32, lbe2026: 31 },
      { month: "Oct-26", budget2026: 33, lbe2026: 32 },
      { month: "Nov-26", budget2026: 34, lbe2026: 33 },
      { month: "Dec-26", budget2026: 35, lbe2026: 34 },
      { month: "Jan-27", budget2026: 36, lbe2026: 35 },
      { month: "Feb-27", budget2026: 37, lbe2026: 36 },
      { month: "Mar-27", budget2026: 38, lbe2026: 37 },
      { month: "Apr-27", budget2026: 39, lbe2026: 38 },
      { month: "May-27", budget2026: 40, lbe2026: 39 },
      { month: "Jun-27", budget2026: 41, lbe2026: 40 },
      { month: "Jul-27", budget2026: 42, lbe2026: 41 },
      { month: "Aug-27", budget2026: 43, lbe2026: 42 },
      { month: "Sep-27", budget2026: 44, lbe2026: 43 },
      { month: "Oct-27", budget2026: 45, lbe2026: 44 },
      { month: "Nov-27", budget2026: 46, lbe2026: 45 },
      { month: "Dec-27", budget2026: 47, lbe2026: 46 },
    ],
  },
};


// Get default data for metrics not defined for a brand
const getDefaultMetricData = () => baseChartData["brand-a"]["compliance"];

export function SummaryTab() {
  const {
    filters,
    updateFilter,
    horizonOptions,
    getDisplayHorizon,
    getBrandLabel,
    getMetricLabel,
  } = useFilters("summary");
  
  const chartRef = useRef<HTMLDivElement>(null);

  const handleExportPDF = async () => {
    try {
    // --- Pick ONE of the three URL strategies below (based on your setup) ---

    // (A) Most reliable (recommended):
    // Put the file at: /public/assets/example_data.xlsx
    // and use this URL:
    const fileUrl = "/assets/example_data.xlsx";

    // (B) If your bundler supports import.meta.url resolution (Vite):
    // const fileUrl = new URL("@/assets/example_data.xlsx", import.meta.url).toString();

    // (C) If your bundler supports importing asset URLs (CRA/Webpack/Next):
    // import exampleXlsxUrl from "@/assets/example_data.xlsx";
    // const fileUrl = exampleXlsxUrl;

    const res = await fetch(fileUrl);
    if (!res.ok) throw new Error(`Failed to fetch file: ${res.status} ${res.statusText}`);

    const blob = await res.blob();

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `example_data_${new Date().toISOString().split("T")[0]}.xlsx`;

    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
  } catch (e) {
    console.error("Error downloading Excel:", e);
  }
  };

  const { chartData, tableData, tableMonths, metricUnit, metricSuffix } = useMemo(() => {
    const brandData = baseChartData[filters.brand] || baseChartData["brand-a"];
    const metricData = brandData[filters.metric] || getDefaultMetricData();

    const startIdx = monthlyHorizonOptions.findIndex(
      (o) => o.value === filters.horizonStart
    );
    const endIdx = monthlyHorizonOptions.findIndex(
      (o) => o.value === filters.horizonEnd
    );

    const lineMultiplier = getLineMultiplier(filters.line);
    const indicationMultiplier = getIndicationMultiplier(filters.indication);
    const multiplier = lineMultiplier * indicationMultiplier;

    let filteredData = metricData;
    let months: string[] = [];

    if (filters.granularity === "annually") {
      const startYear = parseInt(filters.horizonStart, 10);
      const endYear = parseInt(filters.horizonEnd, 10);

      const annualData: { month: string; budget2026: number; lbe2026: number }[] = [];

      for (let year = startYear; year <= endYear; year++) {
        const yearSuffix = year.toString().slice(-2);
        const yearData = metricData.filter((d) => d.month.includes(yearSuffix));

        if (yearData.length > 0) {
          const avgJun = Math.round(
            (yearData.reduce((sum, d) => sum + d.budget2026, 0) / yearData.length) *
              multiplier
          );
          const avgNov = Math.round(
            (yearData.reduce((sum, d) => sum + d.lbe2026, 0) / yearData.length) *
              multiplier
          );

          annualData.push({ month: year.toString(), budget2026: avgJun, lbe2026: avgNov });
        }
      }

      filteredData = annualData;
      months = annualData.map((d) => d.month);
    } else {
      filteredData = metricData.slice(startIdx, endIdx + 1).map((d) => ({
        ...d,
        budget2026: Math.round(d.budget2026 * multiplier * 10) / 10,
        lbe2026: Math.round(d.lbe2026 * multiplier * 10) / 10,
      }));
      months = filteredData.map((d) => d.month);
    }

    // Determine units based on metric type
    let unit = "";
    let suffix = "";
    switch (filters.metric) {
      case "net-revenue":
        unit = "$";
        break;
      case "market-share":
      case "compliance":
      case "access-percent":
      case "discount":
        suffix = "%";
        break;
      case "wac-price":
        unit = "$";
        break;
      case "dose-month":
        // No unit or suffix for dose/month
        break;
    }

    const tableRows: Record<string, string[]> = {};

    if (filters.scenarios.includes("budget2026")) {
      tableRows["Budget 2026"] = filteredData.map((d) => `${unit}${d.budget2026}${suffix}`);
    }
    if (filters.scenarios.includes("lbe2026")) {
      tableRows["LBE 2026"] = filteredData.map((d) => `${unit}${d.lbe2026}${suffix}`);
    }

    return { chartData: filteredData, tableData: tableRows, tableMonths: months, metricUnit: unit, metricSuffix: suffix };
  }, [filters]);

  const yAxisDomain = useMemo(() => {
    const allValues = chartData.flatMap((d) => [d.budget2026, d.lbe2026]);
    const min = Math.min(...allValues);
    const max = Math.max(...allValues);
    
    // Handle different metric types with appropriate ranges
    if (filters.metric === "market-share" || filters.metric === "compliance" || 
        filters.metric === "access-percent" || filters.metric === "discount") {
      return [0, Math.min(100, Math.ceil(max / 10) * 10 + 10)];
    }
    if (filters.metric === "wac-price") {
      return [Math.floor(min / 100) * 100 - 100, Math.ceil(max / 100) * 100 + 100];
    }
    if (filters.metric === "dose-month") {
      return [0, Math.ceil(max) + 1];
    }
    return [0, Math.ceil(max / 10) * 10 + 10];
  }, [chartData, filters.metric]);

  const showbudget2026 = filters.scenarios.includes("budget2026");
  const showlbe2026 = filters.scenarios.includes("lbe2026");

  return (
    <div className="flex flex-col h-full">
      <FilterBar
        variant="summary"
        filters={filters}
        onFilterChange={updateFilter}
        horizonOptions={horizonOptions}
        onExport={handleExportPDF}
      />

      <div className="flex-1 p-6 bg-background overflow-auto" ref={chartRef}>
        {/* Chart Section */}
        <div className="bg-card rounded border border-border p-6 mb-6">
          <h2 className="text-xl font-semibold text-center text-foreground mb-4">
            {getMetricLabel()} {metricUnit && `(${metricUnit})`}{metricSuffix && `(${metricSuffix})`} -{" "}
            {getBrandLabel()} ({getDisplayHorizon()})
          </h2>

          <ResponsiveContainer width="100%" height={350}>
            <LineChart
              data={chartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
            >
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={{ stroke: "hsl(var(--border))" }}
              />
              <YAxis
                tickFormatter={(value) => `${metricUnit}${value}${metricSuffix}`}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickLine={{ stroke: "hsl(var(--border))" }}
                domain={yAxisDomain}
              />
              <Tooltip
                formatter={(value: number) => [
                  `${metricUnit}${value}${metricSuffix}`,
                  "",
                ]}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "4px",
                }}
              />
              <Legend />

              {showbudget2026 && (
                <Line
                  type="monotone"
                  dataKey="budget2026"
                  stroke="hsl(var(--chart-primary))"
                  strokeWidth={2}
                  dot={false}
                  name="Budget 2026"
                />
              )}
              {showlbe2026 && (
                <Line
                  type="monotone"
                  dataKey="lbe2026"
                  stroke="hsl(var(--chart-secondary))"
                  strokeWidth={2}
                  dot={false}
                  name="LBE 2026"
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Data Table */}
        <div className="bg-card rounded border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-900 text-dashboard-table-header-foreground">
                <th className="px-3 py-2 text-left font-semibold sticky left-0 bg-dashboard-table-header"></th>
                {tableMonths.map((month) => (
                  <th
                    key={month}
                    className="px-3 py-2 text-center font-semibold whitespace-nowrap"
                  >
                    {month}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(tableData).map(([scenario, values], idx) => (
                <tr
                  key={scenario}
                  className={idx % 2 === 0 ? "bg-card" : "bg-muted/30"}
                >
                  <td className="px-3 py-2 font-medium text-foreground sticky left-0 bg-inherit border-r border-border">
                    {scenario}
                  </td>
                  {values.map((value, i) => (
                    <td key={i} className="px-3 py-2 text-center text-foreground">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
