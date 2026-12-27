import { memberRepository } from "../repositories/member-repository";

export const memberService = {
  registerSelfie(eventId: string, embedding: number[], modelVersion: string) {
    return memberRepository.registerSelfie(eventId, embedding, modelVersion);
  },
  deleteSelfie(eventId: string) {
    return memberRepository.deleteSelfie(eventId);
  },
  getMembership(eventId: string) {
    return memberRepository.getMembership(eventId);
  },
  getMyPhotos(eventId: string) {
    return memberRepository.getMyPhotos(eventId);
  },
};
