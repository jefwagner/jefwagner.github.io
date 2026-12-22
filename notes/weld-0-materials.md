# weld-0: AISI 1018 material data

Implemented in `sim/weld-0/materials.py`; plotted by the post's
`properties.js`. Temperatures in K unless marked. Checked 2026-12-22.
**No single source covers 1018 from room temperature to the melt**, so the
curves are joined from the sources below.

## Values

| Property | Range | Value | Source | Is it 1018? |
|---|---|---|---|---|
| Composition | - | C 0.18, Mn 0.75 wt% (C ≤ 0.20, Mn 0.60-0.90; P, S ignored) | [Elgin], [FJS] | yes, mid-range |
| ρ at 293 K | - | 7870 kg/m³ | [Elgin] | yes |
| ρ, ferrite | to 990 | 7870 - 0.297θ - 5.62e-5θ² (θ in °C) | [Mills] Eq. 25 | equation, 1018 value at 293 K |
| ρ, austenite | 1084 to melting | (8100 - 0.506θ)(1 - 0.0146 %C) | [Mills] Eqs. 24, 26 | equation, 1018 carbon |
| ρ, liquid | to 2000 | solid at T_l - 42 - 250, then -0.835 per K | [Mills] Eqs. 27, 28 | low-alloy steel |
| k, solid | to 1073 | 54 - 0.0333θ | [EC3] | carbon steel |
| k, austenite | 1184 to melting | 25.4 + 0.013(T - 1184) | [Mills] Eq. 40 | low-alloy steel |
| k, liquid | to 2000 | k_solid(T_l)/1.07, then +0.015 per K | [Mills] §2.6 | low-alloy steel |
| c_p, solid | to 1473 | EN 1993-1-2 Eqs. 3.2a-d, with the 5000 J/(kg K) transformation peak at 735 °C | [EC3] | carbon steel |
| c_p, austenite | 1473-1665 | 650-679 J/(kg K) | [JANAF] γ-Fe | pure iron |
| c_p, liquid | to 3133 | 824 J/(kg K) (46.024 J/(mol K)) | [JANAF] | pure iron |
| L_f | - | 247.2 kJ/kg (72.452 - 58.645 kJ/mol) | [JANAF] | pure iron |
| T_l | - | 1787 K, ± 4 K | [Mills] Eq. 9 (Miettinen & Howe) | equation, 1018 composition |
| T_s | - | 1745 K | [Zhang] Table II | **no: ASTM A36** |
| A1 / A3 | - | 990 K / 1084 K | [Mills] Eqs. 15, 13 | Fe-C, 0.18% C |
| Boiling point | - | 3133 K at 1 bar | [JANAF] | pure iron |

## Joins and extrapolation

- k and ρ are **held constant above 2000 K**, where Mills' data end. The
  pool runs to about 4100 K, so its hottest half uses held values.
- Solid c_p is extended from 1665 K to T_s along the γ-iron line; liquid c_p
  is held above 3133 K.
- k is joined linearly from 1073 to 1184 K; ρ by smoothstep from A1 to A3.
- In the melt range all three are blended by the liquid fraction. EC3's c_p
  has no fusion peak, so latent heat is counted once.
- The two c_p sources agree where they meet: 650 J/(kg K) at 1473 K in both.

## Cross-checks

- [Zhang] uses constant c_p of 703 (solid) and 808 J/(kg K) (liquid) and
  T_l = 1785 K for A36; the curves here give about 690, 824 and 1787 K.
- MatWeb lists k = 51.9 W/(m K) for 1018 at room temperature; EC3 gives 53.3.
- A measurement on liquid iron found 38.7 ± 2.5 W/(m K) over 1794-2050 K
  (seen in a search summary only, paper not read); Mills gives 31-34 here.

## Weak points

- **T_s is the least certain value.** Mills' Fe-C formula gives 1778 K
  (ignores Mn). MakeItFrom lists 1693 K / 1733 K for 1018, with no source.
  `run.py melt` tests that range; see `weld-0-simulation.md`.
- [Zhang] raises liquid k to 88.2 W/(m K) to stand in for unresolved
  convection. Level 0 deliberately does not.
- The heat-affected zone uses A1 = 990 K, an equilibrium value. Real Ac1 on
  heating is higher: 780-812 °C for an X80 steel at 1-500 °C/s [Ac1]. So the
  drawn zone is, if anything, too large.

## Sources

- [Mills] K. C. Mills et al., ISIJ International 56 (2016) 274-281,
  doi:10.2355/isijinternational.ISIJINT-2015-365. It takes many equations
  from Jablonka et al. and Miettinen & Howe.
- [EC3] EN 1993-1-2:2005, §3.4.1.2 and §3.4.1.3 (read in a BS EN copy).
- [JANAF] NIST-JANAF tables, Fe (reference state):
  https://janaf.nist.gov/tables/Fe-003.html
- [Zhang] W. Zhang, C.-H. Kim, T. DebRoy, J. Appl. Phys. 95 (2004), part II,
  Table II, doi:10.1063/1.1699486.
- [Elgin] Carbon Steel Grade 1018 data sheet, MW Components (Elgin).
- [FJS] Orhorhoro & Oghoghorie, FUDMA J. Sci., GTAW of AISI 1018 (0.18% C):
  https://fjs.fudutsinma.edu.ng/index.php/fjs/article/view/5079
- [Ac1] A. Hintze Cesaro & P. F. Mendez, Welding Journal 100 (Oct 2021) 338-s, Table 2 (X80 steel):
  https://s3.amazonaws.com/WJ-www.aws.org/supplement/2021.100.030.pdf
