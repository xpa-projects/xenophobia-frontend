/**
 * Player cards (spec player-card) sit in the DOM beside every member's face as closed popovers, which a
 * browser neither shows nor reads; jsdom applies no popover styles, so a row's text would include its
 * card. Tests checking what a row itself shows remove the cards first.
 */
export function removePlayerCards(root: ParentNode = document): void {
  root.querySelectorAll("[data-player-card]").forEach((card) => card.remove());
}
