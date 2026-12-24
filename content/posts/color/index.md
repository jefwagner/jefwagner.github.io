+++
title = "TODO: title"
date = 2026-12-23
description = "Math-y exploration of color"
draft = true

[extra]
math = true       # KaTeX; write math as ```math fences / `$...$` code
# plotly = true     # Plotly + widgets.js
widgets = true    # widgets.js only
# hero_image = "img/x.png"
+++

# Color

This post is a physicist's ramblings and is kind-of notes to myself as I try to understand 'color'. 

I'll start by saying color is a quality of things we see, and we DO know something about how that works. We see by: 
1. light coming into our eyes, 
2. exciting cells in the eyes which send signals to the brain, 
3. which then processes that signal and 'displays' the processed image to our conscious mind.

Let's break down what 'color' is by looking at each of those steps:
* Color as a wavelength of light, then as a spectrum of light
* Color as excitation of color sensitive cells in our eyes
* Color as signals to the brain from structures of multiple interacting cells in our eyes
* Color as a process in our brain yielding interesting perceptual illusions

## Light as Electromagnetic Waves

The first step is 'light coming into our eyes' so let's start by describing light in the language of physics. Light is electromagnetic waves that are in a part of the electromagnetic spectrum. So the next step is describing electromagnetic waves. 

In the 19th century it was discovered that the electric and magnetic fields interact with each other such that a changing electric field creates a magnetic field, and a changing magnetic field creates an electric field. As you can see, this creates a feedback loop E-field -> M-field -> E-field -> M-field that propagates in space and time as a wave.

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
<figcaption>TODO: jef writes this</figcaption>
</figure>

The amplitude will be related to the amount of energy in the wave, and we will completely ignore phase and polarization for now. That leaves us with wavelength to differentiate electromagnetic waves. We can then lay out all the EM waves on what we call the electromagnetic spectrum. From long wavelength to short we get:

radio -> microwave -> infra-red -> visible light(ROYGBIV) -> ultra-violet -> x-ray -> gamma-ray

Notice that visible light is broken up into a rainbow: red on one end, blue/violet on the other. This gives our first blush at defining color:

> 'Color is a particular wavelength of electromagnetic wave.'

<figure>
{{ <widget src="wavelength.js" height={260} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>

This is a great starting point, but it is NOT the full story.

### Spectrum

That's all good for sinusoidal waves, but most light sources in nature will not produce light as simple sinusoidal waves, and we need a way of talking about arbitrary waveforms. Luckily for us, the equations governing electric and magnetic fields are linear, which is a fancy mathematical term for saying adding two waves works simply by adding their electric and magnetic fields together. No subtle trickery of multiplying or square-rooting, simple addition. As you can imagine, this property greatly simplifies studying these systems and allows us to use the language of Fourier series/transform, which lets us capture ANY EM wave shape as a sum of sinusoidal waves.

Given an arbitrary waveform, we will now say that light that comes into the eye is a mix of waves of different wavelengths. So how do we capture this? Let's start with a verbal description: this light has some waves of different total amplitudes across various visible wavelengths, 7/10ths of the total amplitude in red wavelengths, 2/10ths in orange, 1/10th in yellow, and none in other wavelengths. The common way to represent that would be a histogram, and we call that histogram the `spectrum` of that incoming light, and often mathematically capture this as a function, intensity vs wavelength, `$I(\lambda)$`. This gives us the second, more subtle version of defining color. We typically normalize the spectrum so that the summed (integrated) total amplitude in all buckets is 1. 

> 'Color is the spectrum of visible wavelength electromagnetic waves.'

<figure>
{{ <widget src="wave-builder.js" height={540} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>

## Interaction of light with color sensitive photoreceptor cells: RGB color space

We've quantified what we can measure: light as an electromagnetic wave. Moving on to the next level, we want to model how light excites cells in the retina. There are three main types of cone cells that each respond to a different set of wavelengths and are named according to the wavelength to which they are most sensitive: 

* L-cones (long), that are most sensitive to red/orange light (note the first definition of color as a light with a given wavelength!)
* M-cones (medium), that are most sensitive to green light
* S-cones (short), that are most sensitive to blue light 

The sensitivity of the cone cells can be mathematically modeled as a function of the light wavelength `$S_T(\lambda)$`, where `$T \in \{L, M, S\}$` specifies the type of cone cell. The fact that we have three different cell types each responding to somewhat overlapping regions of the electromagnetic spectrum is why we say we have trichromatic vision. The strength of the response[^cone_response] depends on both the intensity of the light incident on the cell AND the sensitivity of the cell to that wavelength. Mathematically we represent this relationship as a simple product, and the strength of the response is dependent on summing (integrating) over the full set of wavelengths:
```math
R_T = \ln \int I(\lambda) S_T(\lambda) \; \mathrm{d} \lambda,
```
where we also note that the response is logarithmic - doubling the intensity only increases the response by a fixed amount, leading to a very large dynamic range of light intensities that can be sensed by the photoreceptors.

<figure>
{{ <widget src="cones.js" height={460} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>

[^cone_response]: The physical quantity that captures the response is the electrical potential difference across the cell membrane, which is also called the polarization - and that polarization is confusingly unrelated to the polarization of E&M waves.

This three-wavelength or trichromatic structure of the eye explains why most electronic devices define color as an admixture of red, green, and blue lights, and can be captured as the simple sum of three source spectra:
```math
I_{RGB}(\lambda) = P_R \omega_R(\lambda)
+ P_G \omega_G(\lambda)
+ P_B \omega_B(\lambda),
```
where `$\omega_C(\lambda)$` is the spectrum of the light source for the given color channel `$C \in \{R, G, B\}$` and the `$P_C$` terms are multiplicative constants determining how much of each spectrum is included. This gives a third definition of color often used for simple digital images:

> 'Color is a combination of red, green, and blue lights'

If we know the spectrum of the red, green, and blue light sources[^source_details] we still want to know how much of each color light to add to achieve a color that looks the same to a human. The mathematical problem is this: given an input spectrum `$I(\lambda)$` what values of `$P_R$`, `$P_G$`, and `$P_B$` are needed such that the `$I_{RGB}(\lambda)$` gives the same responses `$R_L$`, `$R_M$`, and `$R_S$`:
```math
\begin{pmatrix}
e^{R_L} \\ e^{R_M} \\ e^{R_S}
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
gives the partial response for each of the `$T$` type cells for each of the `$C$` color
light sources.

<figure>
{{ <widget src="spectral-rgb.js" height={440} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>

<figure>
{{ <widget src="rgb-match.js" height={590} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>

[^source_details]: Different light sources tend to have very different spectral responses.  Lasers have very narrow spectra, LEDs broader spectra, phosphors on CRT screens have yet again different spectra, and so-called broad-spectrum incandescent lights with filters can have nearly arbitrary spectra.

## TODO: Color opponency theory: Lab color space

We've quantified what we can measure: light as an electromagnetic wave. Moving on to the next level, we want to model how light excites cells in the retina to send signals to the brain. There are a great many varieties of specialized cells in the eyes that play a role in vision, but for these notes I want to try and strike a delicate balance of being general enough to be understood while having enough detail to get enough of the story. To understand their role in color, we will look at the 'Center-Surround' and 'Color Opponency' models to try and build up a quantitative understanding of the signals sent to the brain.

Let's start with the following model for light entering and illuminating cells in the eye: Light with a given spectrum lands on a patch of cells and each cell in the patch sees the same spectrum. We will separate those cells into three groups: photoreceptor cells (cone cells for color vision) that respond to the light incident on the cell and encode the signal as a smoothly varying potential across the cell membrane, bipolar cells that receive a signal from the photoreceptors AND neighboring bipolar cells and also encode the signal as a smoothly varying potential across the cell, and retinal ganglion cells which receive a signal from the bipolar cells and encode the signal as a time-sequence of equal amplitude pulses (called a spike train) of potential across the cell membrane (called action potentials). It is the spike train of action potentials that is the signal sent to the brain. The ultimate goal of this section is to get a quantitative understanding of how light with a given spectrum leads to signals sent to the brain.

### Center-Surround and Color Opponency

The signal from the cone cells is transferred to the bipolar cells through a neurotransmitter whose rate of release is modulated by the smoothly varying potential. (In detail, the rate of release is suppressed or reduced as more light is absorbed by the cell, but the specifics are not important for the story). That signal is then fed into the bipolar cells. There are two types of bipolar cells: ON cells, whose signal increases as a response to more light from the photoreceptor, and OFF cells, whose signal is decreased as a response to more light from the photoreceptors. In addition to the signal from a directly connected photoreceptor, the response is inhibited by the average of the signal from the neighboring photoreceptors.



