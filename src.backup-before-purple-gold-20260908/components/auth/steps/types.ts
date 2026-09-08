// Advanced Professional Registration Form — shared shape every wizard
// step in this directory takes. `onBack` is optional since step 1 has
// nowhere to go back to.
export type StepProps = {
  onNext: () => void;
  onBack?: () => void;
};
