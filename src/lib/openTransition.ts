export type RectLike = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type OpenTransitionDetail = {
  rect: RectLike;
  image: string;
  title: string;
};

export const OPEN_LECTURE_EVENT = "ic:open-lecture";
export const BOARD_READY_EVENT = "ic:board-ready";

export function beginOpenTransition(detail: OpenTransitionDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<OpenTransitionDetail>(OPEN_LECTURE_EVENT, { detail }));
}

export function announceBoardReady(rect: RectLike): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<RectLike>(BOARD_READY_EVENT, { detail: rect }));
}
