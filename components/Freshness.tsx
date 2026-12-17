import { useEffect, useState } from "react";

export default function Freshness({ generated }: { generated: string }) {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    const update = () =>
      setStale(Date.now() - Date.parse(generated) > 48 * 3600000);
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [generated]);
  return stale ? (
    <p role="status" className="mt-3 text-sm text-amber-800">
      Snapshot older than 48 hours. Recent reports may be missing.
    </p>
  ) : null;
}
