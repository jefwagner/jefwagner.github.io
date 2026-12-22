+++
title = "Physically Modeling Welding: Level 0 - the spherical cow"
date = 2026-12-22
description = "Spherical cow model for welding"
draft = false

[extra]
math = true       # KaTeX; write math as ```math fences / `$...$` code
plotly = true     # Plotly + widgets.js
# widgets = true    # widgets.js only
# hero_image = "img/x.png"
+++

I've got a new job working as a software engineer doing embedded software development
for welding equipment, and I want to understand the welding process in my own way.
It always helps for development if you understand how the equipment is used, and why it
behaves in certain ways. I am not a welder and don't have that experience; my background
is computational physics. In order to understand the welding process, I want to build up
a computational model based on fundamental physics.

Welding is a beautifully complex process. The process involves all 4 phases of matter -
plasma of the arc between torch and workpiece, flowing shielding gas, the liquid phase
of the melt-puddle, and the solid phase of the rest of the workpiece. This is a lot to
try and do all at once, so we'll proceed in a typical physics-y 'spherical cow' Level 0
model, use that to create a numerical simulation, and slowly add complications a piece
at a time.

<figure>
<div class="figure-pair">
<img src="four-phases.svg" alt="Arc weld cross-section: tungsten electrode, nozzle, arc plasma, shielding gas, air, liquid melt pool, solid plate">
<img src="level-0.svg" alt="Level 0: solid plate, liquid melt pool, Gaussian heat flux">
</div>
<figcaption>
    Diagram showing the components in typical tungsten arc welding. In our level 0 model
    the energy input will be modeled as a Gaussian with a known radius as shown in the
    right hand diagram.
</figcaption>
</figure>

Let's start with a description of the setup of the welding process to model: The workpiece
is constructed as a joint between two pieces. The torch is positioned above the joint,
an arc is struck heating then melting the material (and optionally some filler material)
and the torch is then moved along the joint melting and joining the workpiece along the
entire joint, then stopping and letting the workpiece cool.

Now the first set of simplifications:
* We will assume an infinitely long joint with uniform cross-section (translational 
  symmetry).
* We will look at the process far from start and far before the end
* We will assume that the torch moves along the joint at fixed speed

These simplifications allow us to model the process as a steady state process[^steady-state]
by working in the so-called 'torch frame' where the torch is treated as stationary and
the workpiece moving. The workpiece in front of (leading into) the torch starts at
ambient temperature, it heats up under the torch, and cools behind (leading away from)
the torch.

[^steady-state]: I have left the time derivative in, even though I called it a steady state,
mostly so we can add it back in as we add complications, such as moving the torch back
and forth transverse to the travel direction, or modeling periodic addition of filler
material, or modeling periodic fluid flows - all of which will create a periodic solution
instead of a steady state solution. 

Next simplifications for Level 0:
* Ignore filler material (also known as autogenous welding)
* Ignore thermal expansion[^thermal-expansion]
* Ignore fluid flow

[^thermal-expansion]: If we properly treated thermal expansion, we would have to use the continuity
equation for material flow combined with the heat equation to give the
heat-advection equation whose left-hand side simplifies to `$\rho(T) ( \mathbf{u} \cdot
\nabla h(T) + \partial h(T)/ \partial t)$`, where `$\mathbf{u}$` is the local material
flow velocity, that factors out the temperature dependent density. Keeping the explicit
temperature dependence does lead to breaking mass conservation, but the error is only a
few percent. Keeping the explicit dependence also makes it easier to include as we add
back complications later.

Using these next simplifications we can now model the process using the heat equation
to track the energy flow in the workpiece and treating the torch as a simple heat
source. The full equation is written
```math
\rho(T)\left(\frac{\partial h(T)}{\partial t}
- v \frac{\partial h(T)}{\partial y}\right) = 
\nabla \cdot \big( k(T) \nabla T\big) + Q_S,
```
with boundary condition
```math
- k(T) \mathbf{n} \cdot \nabla T = q''_{\text{loss}}(T) - q''_S,
```
where
| Symbol | Name/Description | Units |
|--------|------------------|-------|
| `$x$`, `$y$`, `$z$` | Independent variables describing position in the torch frame | `$\mathrm{m}$` |
| `$t$` | Independent variable describing time in the torch frame | `$\mathrm{s}$` |
| `$\mathbf{n}$` | Outward facing normal vector | unitless |
| `$T$` | Temperature: the unknown dependent variable, as a function of the independent variables | `$\mathrm{K}$` |
| `$v$` | Speed of the workpiece, moving in the `$-y$` direction in the torch frame | `$\mathrm{m/s}$` |
| `$\rho(T)$` | Material density | `$\mathrm{kg/m^3}$` |
| `$h(T)$` | Material specific enthalpy | `$\mathrm{J/kg}$` |
| `$k(T)$` | Material thermal conductivity | `$\mathrm{W/(m\,K)}$` |
| `$Q_S$` | Heat gained from a volumetric modeled heat source | `$\mathrm{W/m^3}$` |
| `$q''_{\text{loss}}(T)$` | Heat loss through the material surface | `$\mathrm{W/m^2}$` |
| `$q''_S$` | Heat gained from a surface modeled heat source | `$\mathrm{W/m^2}$` |

The material specific enthalpy is used both to capture the physics of the material
heating up using the specific heat capacity `$c_p(T)$`, but also the melt using the latent
heat of fusion `$L_f$` across the melt range from the solidus `$T_s$` to liquidus `$T_l$`
temperatures. We can then define the change in specific enthalpy in terms of an effective
heat capacity
```math
\frac{\mathrm{d} h(T)}{\mathrm{d} T} = 
c_p(T) + L_f \frac{\mathrm{d}f_l(T)}{\mathrm{d} T},
```
where `$f_l(T)$` is the liquid fraction, and is a continuous function that is 0 below the
solidus temperature `$T<T_s$`, and 1 above the liquidus temperature `$T>T_l$`. The exact
form of the liquid fraction function can be chosen to help make numerical solutions
more stable, and I'll use the cubic smoothstep function that is `$C^1$` differentiable.

The heat loss through the surface `$q''_{\text{loss}}(T)$` can be from conduction to a
fixture, convection to the flowing shielding gas, convection to the otherwise
static surrounding air, or radiation. That's again a lot - so we will simplify by
modeling this as a simple convective heat loss
```math
q''_{\text{loss}}(T) = h^{\text{eff}}_c(T-T_{\text{env}}),
```
where `$h^{\text{eff}}_c$` is the effective convective heat transfer coefficient (there
is unfortunately notational overlap where `$h$` is both specific enthalpy and heat
transfer coefficient, but I want to stick to standard notations so the subscript will
have to be used to tell it apart) and `$T_{\text{env}}$` is the temperature of the
environment.

For the final step before we can assemble and run the simulation, let's talk about the
heat source. There are several models that can be used, and they differ in how many free
parameters they have and in how well they can model the physics. The simplest is a
surface heating in a Gaussian profile 
```math
q''_S = \frac{3\eta P}{\pi r_b^2}
\exp\left(-\frac{3(x^2 + y^2)}{r_b^2}\right),
```
with just 3 parameters, `$P$` the nominal input power, `$\eta$` the thermal efficiency
or fraction of power absorbed by the workpiece, and `$r_b$` the radius holding
~95% of the power. More complicated heat sources have more parameters that are often
filled in by comparing to experimental 'cut-and-etch' macrographs of the weld. Since
we're trying to start with the simplest model, we will start with the Gaussian and add 
complication later.

Finally we come to building our numerical simulation. Again, focusing on the 
simplest 'spherical cow' system, we will be modeling a simple 'bead on plate', where the
material will be treated as a semi-infinite plate (positive `$z$` into the plate), which
allows us to ignore boundary conditions on the backside of the weld. The simulation with
all simplifications will be solving the steady state problem (`$\partial h / \partial t =
0$`) with no volumetric source term (`$Q_S = 0$`)
```math
- \rho(T) v \frac{\partial h(T)}{\partial y} = 
\nabla \cdot \big( k(T) \nabla T\big),
```
and explicit heat loss and boundary source terms
```math
k(T) \frac{\partial T}{\partial z} = 
h^{\text{eff}}_c(T-T_{\text{env}})
- \frac{3\eta P}{\pi r_b^2}\exp\left(-\frac{3(x^2 + y^2)}{r_b^2}\right).
```

This is a non-linear elliptic boundary value problem since the material properties such
as the thermal conductivity `$k(T)$` and `$c_p(T)$` depend on `$T$` and multiply its
derivative. We will use the Galerkin method on a finite discretization of the workpiece
to solve for the unknown temperature profile `$T(x,y,z)$`. We now need to find or
estimate values for all the material properties or other unknown parameters.

To start we'll model autogenous TIG welding (more technically called Gas Tungsten Arc
Welding or GTAW) at ~12V and 150A for a nominal power of `$P = 1800\,\mathrm{W}$`, with
a typical TIG efficiency of `$\eta=0.7$`, and an arc radius of `$r_b = 4\,
\mathrm{mm}$`, and a travel speed of `$v=2\,\mathrm{mm}/\mathrm{s}$`. For the boundary
condition we'll model the heat loss using an effective lumped constant of
`$h^{\text{eff}}_c = 25\,\mathrm{W/(m^2\,K)}$`[^surface-loss] and a temperature of the
environment of room temperature at `$T_{\text{env}} = 293\,\mathrm{K}$`.

[^surface-loss]: The heat lost through the boundary will vary widely across the simulation,
with radiative losses making a significant fraction at the hottest parts under the arc,
and the convective losses being stronger under the forced flow of the shielding gas, and
being comparatively lower away from the puddle. A single lumped constant was chosen to
try and *average* these changing conditions and simplify the simulation. However, the
surface losses account for less than 2% of power absorbed (20 `$\mathrm{W}$` vs 1260
`$\mathrm{W}$`) in the simulation, so the precise value used has little effect on the
outcome.

For the material properties, we'll make our life easy to start out by choosing to model
AISI 1018 steel for the material. This is a very well-studied (and often simulated)
material. Although no single source lists the values over the entire temperature range
needed for the simulation, pairing and matching sources can give us values for the
following quantities:

* `$c_p(T)$` the specific heat capacity of the material
* `$\rho(T)$` the density of the material
* `$k(T)$` the thermal conductivity of the material
* `$L_f$` the latent heat of fusion of the material
* `$T_s$` the solidus temperature of the material
* `$T_l$` the liquidus temperature of the material

Combining data from a few sources[^caveats] we can construct plots for the thermal conductivity
`$k(T)$`, the density `$\rho(T)$`, and heat capacity `$c_p(T)$`, and integrating the
heat capacity using the latent heat of fusion `$L_f$` we can also construct a plot of
the specific enthalpy `$h(T)$`. Also note that we could not find data for the
thermal conductivity and density above 2000 `$\mathrm{K}$`, so the simulations simply
held fixed constants from that point on.

[^caveats]: The data is either for AISI 1018 or A36 or generic carbon steel or pure iron
to give us values for all parameters used. The full list of references can be found at
the bottom of this post.

{{ <widget src="properties.js" height={520} /> }}

In all plots the vertical yellow bar shows the melt-zone between the solidus and
liquidus temperatures. The most interesting feature that I found in these plots is the
spike in heat capacity around 1000 `$\mathrm{K}$` and the associated sudden changes in
slope in the other quantities. This is due to the two phase transitions; the magnetic
(Curie) phase transition as the steel loses its ferro-magnetic nature, and the
structural (Ferrite-to-Austenite) transition where the crystalline structure of the
material itself changes. Note that the similar spike that _should_ be present in the
heat capacity for the melting transition is NOT captured in this and is instead captured
in the extra latent heat of fusion term we added to the specific enthalpy relationship.

The problem was discretized on a box with `$x$` from 0 to 50 `$\mathrm{mm}$`
(using the symmetry of the problem for `$x<0$`), `$y$` from +50 `$\mathrm{mm}$`
upstream to -100 `$\mathrm{mm}$` downstream, and `$z$` from 0 to 50
`$\mathrm{mm}$`[^boundary_conditions] using a graded mesh with a finer mesh defined for
a box around the weld pool. It used quadratic elements with a total of ~67,000 unknowns,
and the non-linear problem was solved using Newton's method starting from
constant-property solutions. In forming the weak form of the differential equation, the
advected quantity is
```math
G = \int \rho \, \mathrm{d} h,
```
such that when integrating by parts the latent heat, as found in the derivative of the
specific enthalpy, is conserved even when variation in temperature for a single element
spans the entire melt-range. 

[^boundary_conditions]: Even though I stated above that I would model a semi-infinite
plate, we instead have a `$50 \times 150 \times 50\,\mathrm{mm}$` block so we need some
boundary conditions that give us the behavior of a semi-infinite plate. First since the
system is symmetric in `$x$`, we have the condition that `$\partial{T}/\partial
x = 0$` on the `$x=0$` boundary. Next, to account for the new material moving into the
simulation zone, we specify that we have the material entering with temperature at the 
temperature of the environment `$T_{\text{env}}$` at the upstream `$y=+50\,\mathrm{mm}$`.
At the downstream edge we say at `$y=-100\,\mathrm{mm}$` and at the other boundaries
`$x=50\,\mathrm{mm}$` and `$z=50\,\mathrm{mm}$` we have a no-conducted-heat boundary. So
the only way for energy to leave the system is either through surface losses or as
thermal energy carried out as the material exits the simulation region.

A full solve took ~5 minutes with two cases sharing 4 CPUs. The numerical solution's 
validity was tested by comparing with an analytic solution with fixed
material properties (0.04% error), looking at energy balance (0.02%), and looking for a
change in pool size when refining the mesh (0.4%).

Now for the results! The first visualization below shows a heat-map on a cutaway of
the material moving under the torch. Tracer dots in white show the movement of the
material under the torch[^no_flow]. The slider at the top moves the depth of a large blue dot,
which represents a temperature probe at a fixed depth that will pass directly under the
torch. As the blue dot moves it traces out the temperature. One striking result of this
simulation is that it shows the material going well past the boiling point with a peak
temperature of 4110 `$\mathrm{K}$` well past the 3133 `$\mathrm{K}$` boiling point of
iron. Any point that went above the boiling point is shown in bright purple in the
visualizations. Heating above the boiling point can happen in actual welding, but is not
typical for TIG welding and shows that we are missing crucial features in our model such
as fluid flow and mixing that would more quickly transfer heat in the fluid region.

[^no_flow]: Please remember that this level 0 model does NOT model fluid flow, so the
tracer dots should NOT be considered the same as a tracer particle in a fluid
simulation.

{{ <widget src="cutaway.js" height={600} /> }}

There is a lot going on with the visualization above, so below we show a simple static
visualization that shows a static temperature plot in a top-down, side-on view, and a
cross-section taken transverse to the travel speed (a view not seen in the above plot).

{{ <widget src="slices.js" height={500} /> }}

Below is a visualization of what a 'cut-and-etch' macrograph would look like as it
captures the maximum temperature reached for every point in the cross-section throughout
the weld process. This simulation shows that the fusion zone would extend to a depth of
penetration of about 2 `$\mathrm{mm}$`. This is shallower than I expect, having seen a
few macrographs from the Weld Engineers that I work with, but I will have to wait until
I can get measurements that match the simulations before I make more quantitative
assessments. The visualization also shows the heat affected zone, which is the region
that has not melted, but has undergone some microstructure change.

{{ <widget src="etch.js" height={350} /> }}

Finally, we have a parameter space explorer to see how changing the parameters of our
power source will affect the size and shape of the weld-puddle. Drag the sliders to any
of 5 power levels between 1200 and 2400 `$\mathrm{W}$`, travel speeds at 1, 2, and 4
`$\mathrm{mm}/\mathrm{s}$`, and arc radii of 3, 4, and 5 `$\mathrm{mm}$`. There were two
particular areas I was looking at, either comparing energy per length input vs
weld-puddle size or looking at the effect from a smaller arc radius. It is interesting
that even though the energy input per length is the same, the pool size grows for faster
travel speeds. This is due to the heat having more time to diffuse more at slow travel
speeds, and should theoretically be more prominent in materials with higher thermal
conductivity such as aluminum. Second and most striking to me, is that by shortening
the arc radius (a 'tighter arc' accomplished from a closer torch to work distance) the
depth of penetration always increased and width decreased in most cases with fixed power
and travel speed.

{{ <widget src="explorer.js" height={540} /> }}

So this was interesting! But this was a simple 'level 0' model, and we saw a few issues
with it - notably that it predicted temperatures well above the boiling point of pure
iron, and we suspect that the macrograph visualization will not match the cut-and-etch
macrographs from physical samples. In the next post about weld-physics we will add back
in a few details we've left out of this model[^additional_details] and see what changes.

[^additional_details]: I'm not sure exactly what details those will be at this time. If
possible I would like to obtain some cut-and-etch macrographs that I can use for
comparison and to help fit some of the parameters for a more complex heat-source. If I
can't obtain those, we can always just add back in some of the missing physics such as
fluid flow and using filler materials.

## References

1. K. C. Mills, S. Karagadde, P. D. Lee, L. Yuan and F. Shahbazian, "Calculation of
   Physical Properties for Use in Models of Continuous Casting Process-Part 2: Steels",
   *ISIJ International* **56**(2), 274-281 (2016).
   [doi:10.2355/isijinternational.ISIJINT-2015-365](https://doi.org/10.2355/isijinternational.ISIJINT-2015-365)
2. EN 1993-1-2:2005, *Eurocode 3: Design of steel structures - Part 1-2: General rules -
   Structural fire design*, European Committee for Standardization (CEN), sections 3.4.1.2
   and 3.4.1.3.
3. M. W. Chase Jr., *NIST-JANAF Thermochemical Tables*, 4th ed. (1998), iron (Fe),
   reference state. [janaf.nist.gov/tables/Fe-003.html](https://janaf.nist.gov/tables/Fe-003.html)
4. W. Zhang, C.-H. Kim and T. DebRoy, "Heat and fluid flow in complex joints during gas
   metal arc welding - Part II: Application to fillet welding of mild steel", *Journal of
   Applied Physics* **95**(9), 5220-5229 (2004).
   [doi:10.1063/1.1699486](https://doi.org/10.1063/1.1699486)
5. Elgin (MW Components), *Carbon Steel Grade 1018 Data Sheet*.
   [PDF](https://www.mwcomponents.com/uploads/Resource-Center/Elgin-Material-Sheets/Carbon-Steel-Grade-1018-Data-Sheet_Elgin.pdf)
6. E. K. Orhorhoro and O. Oghoghorie, "Computational Thermal Analysis of AISI 1018
   Low-Carbon Steel during Gas Tungsten Arc Welding", *FUDMA Journal of Sciences*
   **10**(8), 392-400 (2026).
   [doi:10.33003/fjs-2026-1008-5079](https://doi.org/10.33003/fjs-2026-1008-5079)
