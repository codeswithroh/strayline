import { useEffect, useState } from "react";

export function useAtMost(done: boolean, milliseconds: number) {
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setExpired(true), milliseconds);
    return () => clearTimeout(timer);
  }, [milliseconds]);

  return done || expired;
}
