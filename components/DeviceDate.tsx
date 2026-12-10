"use client";

import { useEffect, useState } from "react";
import { formatDeviceDate, type DeviceDateFormat } from "@/lib/device-date";

export function DeviceDate({ format }: { format: DeviceDateFormat }) {
  const [date, setDate] = useState("");

  useEffect(() => {
    const updateDate = () => setDate(formatDeviceDate(new Date(), format));
    updateDate();
    const intervalId = window.setInterval(updateDate, 60_000);

    return () => window.clearInterval(intervalId);
  }, [format]);

  return <time suppressHydrationWarning>{date}</time>;
}
