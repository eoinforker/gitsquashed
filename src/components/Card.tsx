import { ComponentType, forwardRef } from "react";
import { CARD_W, FORMATS, Layout, LayoutProps } from "./card/types";
import Torn from "./card/layouts/Torn";
import Tiles from "./card/layouts/Tiles";
import Finale from "./card/layouts/Finale";
import Ribbon from "./card/layouts/Ribbon";
import Deadpan from "./card/layouts/Deadpan";
import Melt from "./card/layouts/Melt";
import Collect from "./card/layouts/Collect";
import EveryDay from "./card/layouts/EveryDay";
import Sheet from "./card/layouts/Sheet";

export * from "./card/types";

const BODIES: Record<Layout, ComponentType<LayoutProps>> = {
  collect: Collect,
  melt: Melt,
  everyday: EveryDay,
  sheet: Sheet,
  finale: Finale,
  torn: Torn,
  tiles: Tiles,
  ribbon: Ribbon,
  deadpan: Deadpan,
};

const NATIVE: Layout[] = ["collect", "melt", "everyday", "sheet"];

const Card = forwardRef<HTMLDivElement, LayoutProps & { layout: Layout }>(function Card(
  { layout, ...props },
  ref
) {
  const Body = BODIES[layout];
  const height = FORMATS[NATIVE.includes(layout) ? props.format ?? "post" : "post"].height;
  return (
    <div ref={ref} className="uw-card" data-theme={props.theme} style={{ width: CARD_W, height }}>
      <Body {...props} />
    </div>
  );
});

export default Card;
