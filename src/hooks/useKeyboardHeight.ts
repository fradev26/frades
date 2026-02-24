import { useState, useEffect } from "react";

/**
 * Detects mobile virtual keyboard height using the Visual Viewport API.
 * Returns the keyboard height in pixels so components can add bottom padding.
 */
export function useKeyboardHeight() {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      // The difference between window.innerHeight and visualViewport.height
      // is the space taken by the virtual keyboard
      const diff = window.innerHeight - vv.height;
      setKeyboardHeight(diff > 50 ? diff : 0); // threshold to ignore small UI chrome changes
    };

    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  return keyboardHeight;
}
