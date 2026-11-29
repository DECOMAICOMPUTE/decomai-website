import nextVitals from "eslint-config-next/core-web-vitals";

export default [...nextVitals, { ignores: [".next/**", "docs/**", "_archive/**", "next-env.d.ts"] }];
