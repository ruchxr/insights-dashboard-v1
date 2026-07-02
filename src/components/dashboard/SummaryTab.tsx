import { FilterBar } from "./FilterBar";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useFilters, monthlyHorizonOptions } from "@/hooks/useFilters";
import { Fragment, useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { countries, countryColors, getCountryBreakdown } from "@/lib/countries";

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
  const [stackBy, setStackBy] = useState<"country" | "none">("country");
  const [chartType, setChartType] = useState<"bar" | "line">("bar");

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

  const { chartData, tableData, tableMonths, metricUnit, metricSuffix, countryTableSections } = useMemo(() => {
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

    // Per-country breakdown, layered on top of the aggregate series for the
    // "Stack by: Country" chart + table views. Computed once per row/scenario so the
    // chart and table stay in sync.
    const breakdownsByRow = filteredData.map((d) => ({
      budget2026: getCountryBreakdown(d.budget2026, d.month, filters.metric),
      lbe2026: getCountryBreakdown(d.lbe2026, `${d.month}-lbe`, filters.metric),
    }));

    const countryChartData = filteredData.map((d, i) => {
      const row: Record<string, number | string> = { ...d };
      countries.forEach((c) => {
        row[`${c}_budget2026`] = breakdownsByRow[i].budget2026[c];
        row[`${c}_lbe2026`] = breakdownsByRow[i].lbe2026[c];
      });
      return row;
    });

    const countryTableSections = (["budget2026", "lbe2026"] as const)
      .filter((s) => filters.scenarios.includes(s))
      .map((scenario) => {
        const rows = countries.map((c) => ({
          country: c,
          values: breakdownsByRow.map((b) => `${unit}${b[scenario][c]}${suffix}`),
        }));
        const totals = filteredData.map((d) => `${unit}${d[scenario]}${suffix}`);
        return {
          scenario,
          label: scenario === "budget2026" ? "Budget 2026" : "LBE 2026",
          rows,
          totals,
        };
      });

    return {
      chartData: countryChartData,
      tableData: tableRows,
      tableMonths: months,
      metricUnit: unit,
      metricSuffix: suffix,
      countryTableSections,
    };
  }, [filters]);

  const showbudget2026 = filters.scenarios.includes("budget2026");
  const showlbe2026 = filters.scenarios.includes("lbe2026");

  const yAxisDomain = useMemo(() => {
    let allValues: number[];

    if (stackBy === "country") {
      if (chartType === "bar") {
        // Bars stack countries per scenario, so the domain must cover the summed height.
        allValues = chartData.flatMap((d) => {
          const totals: number[] = [];
          if (showbudget2026)
            totals.push(countries.reduce((sum, c) => sum + Number(d[`${c}_budget2026`] || 0), 0));
          if (showlbe2026)
            totals.push(countries.reduce((sum, c) => sum + Number(d[`${c}_lbe2026`] || 0), 0));
          return totals;
        });
      } else {
        // Lines don't stack, so the domain only needs to cover the largest single country value.
        allValues = chartData.flatMap((d) =>
          countries.flatMap((c) => [
            showbudget2026 ? Number(d[`${c}_budget2026`] || 0) : 0,
            showlbe2026 ? Number(d[`${c}_lbe2026`] || 0) : 0,
          ])
        );
      }
    } else {
      allValues = chartData.flatMap((d) => [Number(d.budget2026), Number(d.lbe2026)]);
    }

    if (allValues.length === 0) allValues = [0];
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
  }, [chartData, filters.metric, stackBy, chartType, showbudget2026, showlbe2026]);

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
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <h2 className="text-xl font-semibold text-foreground">
              {getMetricLabel()} {metricUnit && `(${metricUnit})`}{metricSuffix && `(${metricSuffix})`} -{" "}
              {getBrandLabel()} ({getDisplayHorizon()})
            </h2>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-muted-foreground">
                  Stack by
                </label>
                <Select
                  value={stackBy}
                  onValueChange={(v) => setStackBy(v as "country" | "none")}
                >
                  <SelectTrigger className="w-28 h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="country">Country</SelectItem>
                    <SelectItem value="none">None</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex rounded-md border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setChartType("bar")}
                  className={cn(
                    "px-3 py-1.5 text-sm font-medium transition-colors",
                    chartType === "bar"
                      ? "bg-blue-900 text-white"
                      : "bg-card text-foreground hover:bg-muted"
                  )}
                >
                  Columns
                </button>
                <button
                  type="button"
                  onClick={() => setChartType("line")}
                  className={cn(
                    "px-3 py-1.5 text-sm font-medium transition-colors border-l border-border",
                    chartType === "line"
                      ? "bg-blue-900 text-white"
                      : "bg-card text-foreground hover:bg-muted"
                  )}
                >
                  Line
                </button>
              </div>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={350}>
            {chartType === "bar" ? (
              <BarChart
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
                  formatter={(value: number, name: string) => [
                    `${metricUnit}${value}${metricSuffix}`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "4px",
                  }}
                />
                <Legend />

                {stackBy === "country" ? (
                  <>
                    {countries.map((c) => (
                      <Bar
                        key={`${c}-budget2026`}
                        dataKey={`${c}_budget2026`}
                        stackId="budget2026"
                        fill={countryColors[c]}
                        name={c}
                        hide={!showbudget2026}
                      />
                    ))}
                    {countries.map((c) => (
                      <Bar
                        key={`${c}-lbe2026`}
                        dataKey={`${c}_lbe2026`}
                        stackId="lbe2026"
                        fill={countryColors[c]}
                        fillOpacity={0.55}
                        name={c}
                        legendType="none"
                        hide={!showlbe2026}
                      />
                    ))}
                  </>
                ) : (
                  <>
                    {showbudget2026 && (
                      <Bar
                        dataKey="budget2026"
                        fill="hsl(var(--chart-primary))"
                        name="Budget 2026"
                      />
                    )}
                    {showlbe2026 && (
                      <Bar
                        dataKey="lbe2026"
                        fill="hsl(var(--chart-secondary))"
                        name="LBE 2026"
                      />
                    )}
                  </>
                )}
              </BarChart>
            ) : (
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
                  formatter={(value: number, name: string) => [
                    `${metricUnit}${value}${metricSuffix}`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "4px",
                  }}
                />
                <Legend />

                {stackBy === "country" ? (
                  <>
                    {showbudget2026 &&
                      countries.map((c) => (
                        <Line
                          key={`${c}-budget2026`}
                          type="monotone"
                          dataKey={`${c}_budget2026`}
                          stroke={countryColors[c]}
                          strokeWidth={2}
                          dot={false}
                          name={c}
                        />
                      ))}
                    {showlbe2026 &&
                      countries.map((c) => (
                        <Line
                          key={`${c}-lbe2026`}
                          type="monotone"
                          dataKey={`${c}_lbe2026`}
                          stroke={countryColors[c]}
                          strokeWidth={2}
                          strokeDasharray="4 3"
                          dot={false}
                          name={c}
                          legendType="none"
                        />
                      ))}
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Data Table */}
        <div className="bg-card rounded border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-900 text-dashboard-table-header-foreground">
                <th className="px-3 py-2 text-left font-semibold sticky left-0 bg-dashboard-table-header">
                  {stackBy === "country" ? "Country" : ""}
                </th>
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
              {stackBy === "country"
                ? countryTableSections.map((section) => (
                    <Fragment key={section.scenario}>
                      {countryTableSections.length > 1 && (
                        <tr key={`${section.scenario}-header`} className="bg-muted/60">
                          <td
                            colSpan={tableMonths.length + 1}
                            className="px-3 py-1.5 font-semibold text-foreground sticky left-0 bg-muted/60"
                          >
                            {section.label}
                          </td>
                        </tr>
                      )}
                      {section.rows.map((row, idx) => (
                        <tr
                          key={`${section.scenario}-${row.country}`}
                          className={idx % 2 === 0 ? "bg-card" : "bg-muted/30"}
                        >
                          <td className="px-3 py-2 font-medium text-foreground sticky left-0 bg-inherit border-r border-border">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full inline-block"
                                style={{ backgroundColor: countryColors[row.country] }}
                              />
                              {row.country}
                            </span>
                          </td>
                          {row.values.map((value, i) => (
                            <td key={i} className="px-3 py-2 text-center text-foreground">
                              {value}
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr key={`${section.scenario}-total`} className="bg-muted/50 font-semibold">
                        <td className="px-3 py-2 text-foreground sticky left-0 bg-muted/50 border-r border-border">
                          Total
                        </td>
                        {section.totals.map((value, i) => (
                          <td key={i} className="px-3 py-2 text-center text-foreground">
                            {value}
                          </td>
                        ))}
                      </tr>
                    </Fragment>
                  ))
                : Object.entries(tableData).map(([scenario, values], idx) => (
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
