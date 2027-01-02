// Predefined rejection reason templates for recruiter review.
// Advisory text only — every rejection is still a human decision and the
// chosen (or edited) reason is written to the submission notes.
export const REJECT_TEMPLATES: { key: string; label: string; text: string }[] = [
  {
    key: "skills",
    label: "Skills mismatch",
    text: "Thank you for applying. On review, your current skill set does not match the core requirements for this role. We encourage you to apply for roles closer to your experience.",
  },
  {
    key: "experience",
    label: "Experience level",
    text: "Thank you for your interest. This role needs a different level of hands-on experience than your profile currently shows. We will keep your details for more suitable openings.",
  },
  {
    key: "location",
    label: "Location / relocation",
    text: "Thank you for applying. This position requires working from a location that does not fit your stated preference. We will reach out if a role opens closer to you.",
  },
  {
    key: "ctc",
    label: "Compensation mismatch",
    text: "Thank you for your time. The compensation band for this role does not align with your expectation. We will consider you for roles that match your expected range.",
  },
  {
    key: "notice",
    label: "Notice period / availability",
    text: "Thank you for applying. The client needs someone who can join sooner than your available date. We will keep you in mind for roles with a longer runway.",
  },
  {
    key: "filled",
    label: "Position filled",
    text: "Thank you for your interest. This position has now been filled. We will reach out about similar openings that suit your profile.",
  },
  {
    key: "screening",
    label: "Did not clear screening",
    text: "Thank you for applying. Your application did not clear the screening stage for this role. We wish you the best and encourage future applications.",
  },
];
