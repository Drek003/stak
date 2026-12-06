import { Suspense } from "react";

/** `useSearchParams` exige un límite de Suspense para poder generar la página como estática. */
export function withParams(Page: React.ComponentType) {
  return function PageWithParams() {
    return (
      <Suspense>
        <Page />
      </Suspense>
    );
  };
}
