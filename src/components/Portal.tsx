import { createPortal } from "react-dom";

export const Portal = (props: PropsWithChildren) => {
  return createPortal(props.children, document.body);
};
