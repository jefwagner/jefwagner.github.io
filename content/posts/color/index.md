+++
title = "Math-y exploration of color"
date = 2026-12-27
description = "A survey of color from the physics of light and biology of the eye, and how they relate to the different ways we try and define and capture color."
draft = false

[extra]
math = true       # KaTeX; write math as ```math fences / `$...$` code
# plotly = true     # Plotly + widgets.js
widgets = true    # widgets.js only
# hero_image = "img/x.png"
+++

This post is a physicist's ramblings and is kind-of notes to myself as I try to understand 'color'. 

I'll start by saying color is a quality of things we see, and we DO know something about how that works. We see by: 
1. light coming into our eyes, 
2. exciting cells in the eyes, 
3. whose excitation is modulated with other input from other cells to send a signal to the brain.

Let's break down what 'color' is by looking at each of those steps:
1. Color as a wavelength of light, then as a spectrum of light
2. Color as excitation of color sensitive cells in our eyes
3. Color as signals to the brain from structures of multiple interacting cells in our eyes

## Light as Electromagnetic Waves

The first step is 'light coming into our eyes' so let's start by describing light in the language of physics. Light is electromagnetic waves that are in a part of the electromagnetic spectrum. So the next step is describing electromagnetic waves. 

In the 19th century it was discovered that the electric (E) and magnetic (B) fields interact with each other such that a changing electric field creates a magnetic field, and a changing magnetic field creates an electric field. As you can see, this creates a feedback loop E-field -> B-field -> E-field -> B-field that propagates in space and time as a wave.

### Sinusoidal Wave

Let's start by describing a sinusoidal wave. It has the following properties:
* Amplitude
* Wavelength
* Phase
* Polarization

<figure>
<div class="figure-pair">
<img src="em-wave.svg" alt="Linearly polarized electromagnetic wave: the electric field E points up and down, the magnetic field B is perpendicular to it and in phase, and both are perpendicular to the direction of travel. Wavelength, amplitude and polarization are labeled.">
</div>
<figcaption>A diagram of a linearly polarized electromagnetic wave. The electric or E field points up and down, and we would call that 'vertically polarized'. The magnetic or B field points perpendicular to the E field, and the wave travels in a direction perpendicular to both. Amplitude, wavelength, and polarization are labeled. Phase is unlabeled and corresponds to how much the nodes of the wave are shifted compared to some reference.</figcaption>
</figure>

The amplitude will be related to the amount of energy in the wave or intensity[^intensity_def], and we will completely ignore phase and polarization for now. That leaves us with wavelength to differentiate electromagnetic waves. We can then lay out all the EM waves on what we call the electromagnetic spectrum. From long wavelength to short we get:

[^intensity_def]: The intensity of an electromagnetic wave is strictly defined as the power in the wave, time averaged over a full period, and has the units of `$\mathrm{W}/\mathrm{m}^2$` and is proportional to the square of the amplitude.

radio -> microwave -> infra-red -> visible light(ROYGBIV) -> ultra-violet -> x-ray -> gamma-ray

Notice that visible light is broken up into a rainbow: red on one end, blue/violet on the other. This gives our first blush at defining color:

> 'Color is a particular wavelength of electromagnetic wave.'

The figure below lets you explore these so-called 'pure spectral colors'. Note that this is only an approximation because the screen used to view these colors cannot represent them. The figure fades to black at both the long-wavelength end, as the pure spectral color strays into the infra-red, and the short-wavelength end, as the pure spectral color strays into the ultra-violet.

<figure>
{{ <widget src="wavelength.js" height={260} /> }}
<figcaption>A diagram showing a fixed distance that lets you change the wavelength, with an approximation of the pure spectral color.</figcaption>
</figure>

This definition of color as a wavelength is a great starting point, but it is NOT the full story.

### Spectrum

So far we have only described sinusoidal waves, but most light sources in nature will not produce light as simple sinusoidal waves, and we need a way of talking about arbitrary waveforms. Luckily for us, the equations governing electric and magnetic fields are linear, which is a fancy mathematical term for saying adding two waves works simply by adding their electric and magnetic fields together. No subtle trickery of multiplying or square-rooting, simple addition. As you can imagine, this property greatly simplifies studying these systems and allows us to use the language of Fourier series/transform, which lets us capture ANY EM wave shape as a sum of sinusoidal waves.

Given an arbitrary waveform, we will now say that light that comes into the eye is a mix of waves of different wavelengths. So how do we capture this? Let's start with a verbal description: this light has some waves of different intensities across various visible wavelengths, 7/10ths in red wavelengths, 2/10ths in orange, 1/10th in yellow, and none in other wavelengths. The common way to represent that would be a histogram of intensity vs wavelength, and we call that histogram the `spectrum` of that incoming light. In the limit of taking smaller and smaller buckets we recover a function `$I(\lambda)$`, intensity vs wavelength. This gives us the second, more subtle version of defining color.

> 'Color is the spectrum of visible wavelength electromagnetic waves.'

The figure below lets you build a non-sinusoidal wave by adjusting the amount of 5 different fixed wavelength sinusoidal waves.

<figure>
{{ <widget src="wave-builder.js" height={600} /> }}
<figcaption>A spectrum builder: the sliders at the top allow you to adjust the amount of each of 5 different wavelengths of light into a single non-sinusoidal wave shown below. Below that is a histogram form of the spectrum, and a box with the approximate color the eye will see.</figcaption>
</figure>

## Interaction of light with color sensitive photoreceptor cells: RGB color space

We've quantified what we can measure: light as an electromagnetic wave. Moving on to the next level, we want to model how light excites cells in the retina. There are three main types of cone cells that each respond to a different set of wavelengths and are named according to the wavelength to which they are most sensitive: 

* L-cones (long), that are most sensitive to 570 `$\mathrm{nm}$` yellow-green light (note the first definition of color as a light with a given wavelength!)
* M-cones (medium), that are most sensitive to 540 `$\mathrm{nm}$` green light
* S-cones (short), that are most sensitive to 440 `$\mathrm{nm}$` blue light 

The sensitivity of the cone cells can be mathematically modeled as a function of the light wavelength `$S_T(\lambda)$`, where `$T \in \{L, M, S\}$` specifies the type of cone cell. The fact that we have three different cell types each responding to somewhat overlapping regions of the electromagnetic spectrum is why we say we have trichromatic vision. Mathematically we represent the amount of light captured by the photoreceptor as a simple product, and the so-called 'cone excitation' is simply summing (integrating) over the full set of wavelengths:
```math
Q_T = \int I(\lambda) S_T(\lambda) \; \mathrm{d} \lambda,
```
where the subscripted `$Q_T$` symbol on the left hand side of the equation is often written as simply `$L$`, `$M$`, or `$S$`. The figure below allows you to explore how the cone excitation for each cone type changes when excited by a Gaussian light spectrum.

<figure>
{{ <widget src="cones.js" height={460} /> }}
<figcaption>This diagram shows the sensitivity curves for the cone cells in blue, green, and red, as well as the Gaussian incident spectrum in gray. You can use the sliders to change the center, width, and intensity of the incident spectrum. At a width of 0, you will simulate a pure spectral color and how it stimulates the cone cells.</figcaption>
</figure>

The physical response in the cone cell[^cone_response] is a bit more subtle because it depends on the adaptation of the cell to bright or dim environments and allows for a very wide dynamic range.

[^cone_response]: The physical quantity that captures the response is the electrical potential difference across the cell membrane, which is also called the polarization (and that polarization is confusingly unrelated to the polarization of E&M waves). One mathematical model of that response from the cone excitation parameters is the Naka-Rushton equation:

    ```math
    R_T = R_{\max}\,\frac{Q_T^{\,n}}{Q_T^{\,n} + \sigma^n}, \qquad n \approx 1 \text{ for cones},
    ```

    where `$R_T$` is the response polarization, `$R_{\max}$` is the maximum response, and `$\sigma$` is an adaptation parameter that shifts with the background light. In the limit of no cone excitation `$Q_T \ll \sigma$` this gives `$R_T = 0$`, for very large excitation `$Q_T \gg \sigma$` it gives `$R_T = R_{\max}$`, and in the region near `$Q_T = \sigma$` it is approximately logarithmic:

    ```math
    R_T/R_{\max} \approx \tfrac{1}{2} + \tfrac{n}{4} \ln(Q_T/\sigma).
    ```

    This logarithmic response along with the adjusting adaptation parameters allows the eye to respond to a very large dynamic range of excitations.

The idea is simple, that two separate spectra will appear to be the same color if they stimulate the same response in the cone cell excitations. We call these two equal response spectra 'metamers'. This three-wavelength or trichromatic structure of the eye explains why most electronic devices define color as an admixture of red, green, and blue lights, and can be captured as the simple sum of three source spectra:
```math
I_{RGB}(\lambda) = P_R \omega_R(\lambda)
+ P_G \omega_G(\lambda)
+ P_B \omega_B(\lambda),
```
where `$\omega_C(\lambda)$` is the spectrum of the light source for the given color channel `$C \in \{R, G, B\}$` and the `$P_C$` terms are multiplicative constants determining how much of each spectrum is included and are often written simply as the symbols `$R$`, `$G$`, and `$B$`. The particular form of the source spectra depends on the sources used and can differ significantly from phosphors in old-style CRT monitors, to LCD monitors, to LED monitors, to laser sources. This gives a third definition of color often used for simple digital images:

> 'Color is a combination of red, green, and blue lights'

If we know the spectrum of the red, green, and blue light sources[^source_details] we still want to know how much of each color light to add to achieve a color that looks the same to a human. The mathematical problem is this: given an input spectrum `$I(\lambda)$` what values of `$P_R$`, `$P_G$`, and `$P_B$` are needed such that the `$I_{RGB}(\lambda)$` gives the same cone excitations `$Q_L$`, `$Q_M$`, and `$Q_S$`:
```math
\begin{pmatrix}
Q_L \\ Q_M \\ Q_S
\end{pmatrix} =
\begin{pmatrix}
X_{LR} & X_{LG} & X_{LB} \\
X_{MR} & X_{MG} & X_{MB} \\
X_{SR} & X_{SG} & X_{SB}
\end{pmatrix}
\cdot
\begin{pmatrix}
P_R \\ P_G \\ P_B
\end{pmatrix},
```
where
```math
X_{TC} = \int \omega_C(\lambda) S_T(\lambda) \, \mathrm{d} \lambda
```
gives the partial excitation for each of the `$T$` type cells for each of the `$C$` color light sources. It is very interesting to note that for many incident spectra, when solving the equations for the unknowns we will find unphysical negative values for the multiplicative constants. This means that some colors (here using the spectrum definition of color) are not representable with various RGB sources. Conversely, it means that different sources will have different ranges of colors that they can represent. Below is a widget exploring the solved values for the `$P_C$` multiplicative constants for the pure spectral colors for different sources. With the exception of the RGB laser source at their laser wavelengths, **none** of the sources can exactly recreate the pure spectral color!

<figure>
{{ <widget src="spectral-rgb.js" height={440} /> }}
<figcaption>For different RGB sources, this plot shows the multiplicative constants required to give the same cone-excitations for pure spectral colors. The slider lets you show the precise values required for a given wavelength. Any negative values mean the pure spectral color is not reproducible with that source.</figcaption>
</figure>

The result where we **can't** show pure spectral colors on most screens brings up an interesting question: what colors (again using the spectrum definition of color) are reproducible by an RGB light source? Below is a widget that lets you explore various different spectra and the attempt at reproducing them with the RGB source.

<figure>
{{ <widget src="rgb-match.js" height={590} /> }}
<figcaption>For different target spectra and different sources, this widget shows the multiplicative constants required to match. If any are negative the color is not representable, otherwise it is. </figcaption>
</figure>

[^source_details]: Different light sources tend to have very different spectral outputs.  Lasers have very narrow spectra, LEDs broader spectra, phosphors on CRT screens have yet again different spectra, and so-called broad-spectrum incandescent lights with filters can have nearly arbitrary spectra.

## From responses in the eye to signals to the brain

We now know how light can excite the photoreceptor cells in our eyes. Moving on to the next level, we want to model how those excitations are translated into the signals sent to the brain. There are a great many varieties of specialized cells in the eyes that play a role in vision, but for these notes I want to try and strike a delicate balance of being general enough to be understood while having enough detail to get enough of the story. To understand their role in color, we will look at the 'Center-Surround' and 'Color Opponency' models to try and build up a quantitative understanding of the signals sent to the brain.

Let's start with the following model for light entering and illuminating cells in the eye: Light with a given spectrum lands on a patch of cells and each cell in the patch sees the same spectrum. We will separate those cells into four groups: photoreceptor cells, horizontal cells, bipolar cells, and retinal ganglion cells. In addition, the cells are arranged in the pattern shown by the figure.

<figure>
<div class="figure-pair">
<img src="retina-wiring.svg" alt="Center-surround wiring: light falls on a center cone and four surround cones. A horizontal cell collects from the surround cones and feeds back, with a minus sign, on the output of the center cone. The center cone connects to an ON or OFF bipolar cell, then to a ganglion cell that sends spikes to the brain.">
</div>
<figcaption>The signal from the surround photoreceptors is summed by the horizontal cell, which acts as a feedback regulation for the signal from the center cell to the bipolar cell. The bipolar cell then communicates its signal to the retinal ganglion neuron cells, which alters the firing rate of the spike train along the optic nerve to the brain.</figcaption>
</figure>

The signals in the photoreceptor, horizontal, and bipolar cells are carried in the polarization, or voltage across the cell membrane, while the signal in the retinal ganglion cells is carried in the so-called firing rate at which action potentials or transient spikes of potential across the cell membrane are generated by the cell. The signal from the photoreceptor is communicated to the bipolar cell through the release of the neurotransmitter glutamate at the synapse between the cells. The horizontal cell sums the polarization from the surround cells and uses that signal to suppress the signal from the center cell. The bipolar cell, which can be an ON or OFF type, has the effect of offsetting the resting potential bias, and then can either increase or decrease this resting signal to the retinal ganglion cell depending on the input from the center cell. Mathematically, we can represent the strength of the signal for the bipolar cell as:
```math
D = R_{\text{center}} - k \langle R \rangle_{\text{surround}},
```
where the minus shows that it is always suppressing the signal, `$k$` is the surround strength, and the angle-brackets represent averaging over the activation from the surround cells. The firing rate of the retinal ganglion neuron is then directly related to the signal from the bipolar cell and can be represented as:
```math
f_{\text{ON/OFF}} = \max(0, f_0 \pm g D),
```
where `$f_0$` is the resting spike rate at the neutral bias from the ON or OFF cell and the plus-minus depends on whether the bipolar cell is an ON or OFF cell. Now comes the magic: remember that the same light is shining on the entire patch of cells, so the signal on the bipolar cell `$D$` will depend almost completely on the difference between the responses of the center and surround cells. If we have different photoreceptor cone types in the center and surround, then the signals that are sent to the brain are NOT pure cone excitations but combinations based on what the center and surround cell types are. The three structures we will consider are: a patch of `$L$` and `$M$` center cells with the same `$L$` and `$M$` surround, a single `$L$` center with `$L$` and `$M$` surround, and an `$S$` center with `$L$` and `$M$` surround.

* `$(1-k)(L + M)/2$`: senses total brightness of the light, especially in the yellow region.
* `$(1-\tfrac{k}{2})L - \tfrac{k}{2}M$`: difference between red and green wavelengths of light
* `$S - \tfrac{k}{2}(L+M)$`: difference between the blue and yellow wavelengths of light

The figure below is an exploration of that center-surround response for different configurations when excited by pure spectral colors of different wavelengths (again that first definition of color as a wavelength!). It is interesting how weak the red-green opponency response is compared to the blue-yellow, and shows that this model is still likely missing something important.

<figure>
{{ <widget src="center-surround.js" height={680} /> }}
<figcaption>Widget to explore the response sent to the brain from the center-surround structures discussed. In particular, at high <code>$k$</code> note the differential opponency response from the <code>$L-k(L+M)/2$</code> and <code>$S-k(L+M)/2$</code> for the red-green and blue-yellow wavelengths.</figcaption>
</figure>

This structure gives us our final definition of color:

> 'Color is the strength of the brightness, red-green, and blue-yellow signals in the retinal neurons.'

This also gives us a physically motivated justification for the `L*a*b*` (often spoken ell-a-b, not lab) color space[^history], which is intended to be a more perceptually uniform color space, meaning that equal changes in coordinates should lead to equal perceptual color differences. I particularly like these spaces because gradients defined in these spaces tend to look very uniform and look very good (to my eye at least), and in particular my current favorite is [OKLab](https://en.wikipedia.org/wiki/Oklab_color_space) which is both **more** perceptually uniform than CIELAB **and** simpler to convert to and from standard RGB color spaces.

It is very interesting that the XYZ (closely related to the cone excitation values given above) and Lab color spaces were developed well before we could quantitatively measure the physical response of the cells. This was partially done through color matching experiments where people adjusted the intensities of light until the colors were perceptually the same (XYZ color space), and partially through surveys of human perception for color differences (Lab color spaces). It blows my physicist mind that such accurate data and models were developed even though they couldn't eliminate human perception as a required step! The ingenuity and genius of people constantly astounds me.

[^history]: Interestingly, the original `L*a*b*` color space was created well before the full structure and biophysical response of the cells in the retina were known or understood. The 'Commission internationale de l'éclairage' (International Commission on Illumination), abbreviated CIE, was created in 1913, and established the CIE XYZ color space in 1931 which is similar to the response values of the cone cells `$L$`, `$M$`, and `$S$`, but well before those specific values could be measured. In 1942, the scientist Elliot Quincy Adams attempted to map a previous perceptually uniform color space into the XYZ coordinates using simple math, and introduced a model with two distinct opponent colors. The first `L*a*b*`, now known as Hunter L,a,b and developed by Richard Hunter, was based on Adams's work. Later the CIE also adapted Adams's work to the CIELAB `L*a*b*` color space where they added stars to the coordinates to distinguish them from the Hunter Lab space. OKLab is a much more recent development that attempted to make conversion to/from sRGB simpler and make the color space more perceptually uniform. 
