/** Abu Dhabi fines overcrowded homes, so rooms are checked by an admin and shared-bed or partition adverts are refused. */
export const ROOM_RULES = [
  'You are the owner, or you have the owner’s written permission to rent the room.',
  'The tenancy contract is registered in Tawtheeq.',
  'The home is not overcrowded and has no illegal partitions.',
];
export const ROOM_REFUSED = 'Bed space and partition adverts are not accepted. Only a complete, legal room can be listed.';

const REFUSED = /bed[\s-]*spac(e|ing)|partition|bunk\s*bed|sharing\s+bed|ബെഡ്\s*സ്പേ[സ്യ]|പാർട്ടീഷൻ/i;
export const isRefusedRoom = (...text: (string | undefined)[]) => REFUSED.test(text.filter(Boolean).join(' '));
