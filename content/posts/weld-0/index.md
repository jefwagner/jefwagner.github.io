+++
title = "Physically Modeling Welding: Level 0 - the spherical cow"
date = 2026-12-17
description = "Spherical cow model for welding"
draft = true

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
    Diagram showing the components in typical tungsten arc weldig. In our level 0 model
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

These simplifications allow us to model the process as a steady state process (see note)
by working in the so-called 'torch frame' where the torch is treated as stationary and
the workpiece moving. The workpiece in front of (leading into) the torch starts at
ambient temperature, it heats up under the torch, and cools behind (leading away from)
the torch.

Next simplifications for Level 0:
* Ignore filler material (also known as autogenous welding)
* Ignore thermal expansion (see note)
* Ignore fluid flow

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

**Note**: I have left the time derivative in, even though I called it a steady state,
mostly so we can add it back in as we add complications, such as moving the torch back
and forth transverse to the travel direction, or modeling periodic addition of filler
material, or modeling periodic fluid flows - all of which will create a periodic solution
instead of a steady state solution. 

**Note**: If we properly treated thermal expansion, we would have to use the continuity
equation for material flow combined with the heat equation to give the
heat-advection equation whose left-hand side simplifies to `$\rho(T) ( \mathbf{u} \cdot
\nabla h(T) + \partial h(T)/ \partial t)$`, where `$\mathbf{u}$` is the local material
flow velocity, that factors out the temperature dependent density. Keeping the explicit
temperature dependence does lead to breaking mass conservation, but the error is only a
few percent. Keeping the explicit dependence also makes it easier to include as we add
back complications later.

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

This is an elliptic boundary value problem, and we will use Galerkin method on a finite
discretization of the workpiece to solve for the unknown temperature profile
`$T(x,y,z)$`. We now need to find or estimate values for all the material properties or
other unknown parameters.

To start we'll model autogenous TIG welding (more technically called Gas Tungsten Arc
Welding or GTAW) at ~12V and 150A for a nominal power of `$P = 1800\,\mathrm{W}$`, with
a typical TIG efficiency of `$\eta=0.7$`, and an arc radius of `$r_b = 4\,
\mathrm{mm}$`, and a travel speed of `$v=2\,\mathrm{mm}/\mathrm{s}$`. For the boundary
condition we'll model the heat loss using an effective lumped constant of
`$h^{\text{eff}}_c = 25\,\mathrm{W/(m^2\,K)}$`.

For the material properties, we'll make our life easy to start out by choosing to model
AISI 1018 steel for the material. This is a very well-studied (and often simulated)
material. Although no single source list the values over the entire temperature ranged
needed for the simulation, pairing and matching sources can give use values for the
following quantites:

* `$c_p(T)$` the specific heat capacity of the material
* `$\rho(T)$` the density of the material
* `$k(T)$` the thermal conductivity of the material
* `$L_f$` the latent heat of fusion of the material
* `$T_s$` the solidus temperature of the material
* `$T_l$` the liquidus temperature of the material

Combining data from a few sources we can construct plots for the thermal conductivity
`$k(T)$`, the density `$\rho(T)$`, and heat capacity `$c_p(T)$`, and integrating the
heat capacity using the latent heat of fusion `$L_f$` we can also construct a plot of
the specific enthalpy `$h(T)$`. Also note that we could not find data for the thermal
conductivity and density above 2000 `$\mathrm{K}$`, so the simulations simply held fixed
constants from that point on.

{{ <widget src="properties.js" height={520} /> }}

In all plots the vertical yellow bar shows the melt-zone between the solidus and
liquidus temperatures. The most interseting feature that I found in these plots is the
spike in heat capacity around 1000 `$\mathrm{K}$` and the associated discontinuities in
the other quantites. This is due to the two phase transitions; the magnetic (Curie)
phase transtion as the steel loses its ferro-magnetic nature, and the structural 
(Ferrite-to-Austenite) transition where the crystalline structure of the material itself
changes. Note that the similar spike that _should_ be present in the heat capacity for
the melting transition is NOT captured in this and is instead captured in the extra
latenent heat of fusion term we added to the specific enthalpy relationship.

TODO: 
* Show material properties plots (if necessary)
* Show results

{{ <widget src="cutaway.js" height={600} /> }}

TODO: jef writes this

{{ <widget src="slices.js" height={500} /> }}

TODO: jef writes this

{{ <widget src="etch.js" height={350} /> }}

TODO: jef writes this

{{ <widget src="explorer.js" height={540} /> }}

TODO: jef writes this
