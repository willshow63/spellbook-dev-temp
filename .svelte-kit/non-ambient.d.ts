
// this file is generated — do not edit it


declare module "svelte/elements" {
	export interface HTMLAttributes<T> {
		'data-sveltekit-keepfocus'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-noscroll'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-preload-code'?:
			| true
			| ''
			| 'eager'
			| 'viewport'
			| 'hover'
			| 'tap'
			| 'off'
			| undefined
			| null;
		'data-sveltekit-preload-data'?: true | '' | 'hover' | 'tap' | 'off' | undefined | null;
		'data-sveltekit-reload'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-replacestate'?: true | '' | 'off' | undefined | null;
	}
}

export {};


declare module "$app/types" {
	export interface AppTypes {
		RouteId(): "/";
		RouteParams(): {
			
		};
		LayoutParams(): {
			"/": Record<string, never>
		};
		Pathname(): "/";
		ResolvedPathname(): `${"" | `/${string}`}${ReturnType<AppTypes['Pathname']>}`;
		Asset(): "/conditions/blinded.png" | "/conditions/charmed.png" | "/conditions/concentration.png" | "/conditions/deafened.png" | "/conditions/exhaustion.png" | "/conditions/frightened.png" | "/conditions/grappled.png" | "/conditions/incapacitated.png" | "/conditions/invisible.png" | "/conditions/paralyzed.png" | "/conditions/petrified.png" | "/conditions/poisoned.png" | "/conditions/prone.png" | "/conditions/restrained.png" | "/conditions/stunned.png" | "/conditions/surprised.png" | "/conditions/unconscious.png" | "/dice-sets/metallic/manifest.json" | "/dice-sets/metallic/models/d10.glb" | "/dice-sets/metallic/models/d12.glb" | "/dice-sets/metallic/models/d20.glb" | "/dice-sets/metallic/models/d4.glb" | "/dice-sets/metallic/models/d6.glb" | "/dice-sets/metallic/models/d8.glb" | "/dice-sets/metallic/textures/AO.png" | "/dice-sets/metallic/textures/BaseColor.png" | "/dice-sets/metallic/textures/Metallic.png" | "/dice-sets/metallic/textures/Normal.png" | "/dice-sets/metallic/textures/Roughness.png" | "/dice-sets/resin/manifest.json" | "/dice-sets/resin/models/d10.glb" | "/dice-sets/resin/models/d12.glb" | "/dice-sets/resin/models/d20.glb" | "/dice-sets/resin/models/d4.glb" | "/dice-sets/resin/models/d6.glb" | "/dice-sets/resin/models/d8.glb" | "/dice-sets/resin/textures/AO.png" | "/dice-sets/resin/textures/BaseColor.png" | "/dice-sets/resin/textures/Metallic.png" | "/dice-sets/resin/textures/Normal.png" | "/dice-sets/resin/textures/Roughness.png" | "/dice-sets/wood/manifest.json" | "/dice-sets/wood/models/d10.glb" | "/dice-sets/wood/models/d12.glb" | "/dice-sets/wood/models/d20.glb" | "/dice-sets/wood/models/d4.glb" | "/dice-sets/wood/models/d6.glb" | "/dice-sets/wood/models/d8.glb" | "/dice-sets/wood/textures/AO.png" | "/dice-sets/wood/textures/BaseColor.png" | "/dice-sets/wood/textures/Metallic.png" | "/dice-sets/wood/textures/Normal.png" | "/dice-sets/wood/textures/Roughness.png" | "/favicon.ico" | "/gobbo.png" | "/gobbo_castle.png" | "/og-image.png" | "/shapes/2_magic.png" | "/shapes/3magic.png" | "/shapes/4magic.png" | "/shapes/5magic.png" | "/shapes/blankprofile.png" | "/shapes/dice.png" | "/shapes/magic.png" | "/shapes/shield.svg" | "/sounds/dicehit_metal1.mp3" | "/sounds/dicehit_metal10.mp3" | "/sounds/dicehit_metal11.mp3" | "/sounds/dicehit_metal12.mp3" | "/sounds/dicehit_metal2.mp3" | "/sounds/dicehit_metal3.mp3" | "/sounds/dicehit_metal4.mp3" | "/sounds/dicehit_metal5.mp3" | "/sounds/dicehit_metal6.mp3" | "/sounds/dicehit_metal7.mp3" | "/sounds/dicehit_metal8.mp3" | "/sounds/dicehit_metal9.mp3" | "/sounds/dicehit_plastic1.mp3" | "/sounds/dicehit_plastic10.mp3" | "/sounds/dicehit_plastic11.mp3" | "/sounds/dicehit_plastic12.mp3" | "/sounds/dicehit_plastic13.mp3" | "/sounds/dicehit_plastic14.mp3" | "/sounds/dicehit_plastic15.mp3" | "/sounds/dicehit_plastic2.mp3" | "/sounds/dicehit_plastic3.mp3" | "/sounds/dicehit_plastic4.mp3" | "/sounds/dicehit_plastic5.mp3" | "/sounds/dicehit_plastic6.mp3" | "/sounds/dicehit_plastic7.mp3" | "/sounds/dicehit_plastic8.mp3" | "/sounds/dicehit_plastic9.mp3" | "/sounds/dicehit_wood1.mp3" | "/sounds/dicehit_wood10.mp3" | "/sounds/dicehit_wood11.mp3" | "/sounds/dicehit_wood12.mp3" | "/sounds/dicehit_wood2.mp3" | "/sounds/dicehit_wood3.mp3" | "/sounds/dicehit_wood4.mp3" | "/sounds/dicehit_wood5.mp3" | "/sounds/dicehit_wood6.mp3" | "/sounds/dicehit_wood7.mp3" | "/sounds/dicehit_wood8.mp3" | "/sounds/dicehit_wood9.mp3" | "/sounds/surface_felt1.mp3" | "/sounds/surface_felt2.mp3" | "/sounds/surface_felt3.mp3" | "/sounds/surface_felt4.mp3" | "/sounds/surface_felt5.mp3" | "/sounds/surface_felt6.mp3" | "/sounds/surface_felt7.mp3" | "/sounds/surface_metal1.mp3" | "/sounds/surface_metal2.mp3" | "/sounds/surface_metal3.mp3" | "/sounds/surface_metal4.mp3" | "/sounds/surface_metal5.mp3" | "/sounds/surface_metal6.mp3" | "/sounds/surface_metal7.mp3" | "/sounds/surface_metal8.mp3" | "/sounds/surface_metal9.mp3" | "/sounds/surface_wood_table1.mp3" | "/sounds/surface_wood_table2.mp3" | "/sounds/surface_wood_table3.mp3" | "/sounds/surface_wood_table4.mp3" | "/sounds/surface_wood_table5.mp3" | "/sounds/surface_wood_table6.mp3" | "/sounds/surface_wood_table7.mp3" | "/sounds/surface_wood_tray1.mp3" | "/sounds/surface_wood_tray2.mp3" | "/sounds/surface_wood_tray3.mp3" | "/sounds/surface_wood_tray4.mp3" | "/sounds/surface_wood_tray5.mp3" | "/sounds/surface_wood_tray6.mp3" | "/sounds/surface_wood_tray7.mp3" | string & {};
	}
}