import type { SlasherState } from "../shared";
import { applyCameraShake, getFaceFrontLocation } from "@/lib/misc";
import { randomFloat } from "@/lib/number";
import * as vec3 from "@/lib/vec3";
import * as mc from "@minecraft/server";
import { StateName } from "../shared";

export function isValidSawTarget(entity: mc.Entity): boolean {
	if (!entity.isValid) return false;

	const health = entity.getComponent(mc.EntityComponentTypes.Health);
	return health !== undefined && health.currentValue > 0;
}

export const SawLoopState: SlasherState = {
	name: StateName.SawLoop,

	onEnter({ s }) {
		const target = s.sawTarget;
		if (!target || !isValidSawTarget(target)) return StateName.SawFinish;

		s.dimension.playSound("slasher.slasher.thud", getFaceFrontLocation(s.player), {
			volume: 0.7,
		});

		s.player.startItemCooldown("slasher_saw_loop", 2);

		s.sawTargetLockAt = target.location;
		s.sawAttackerLockAt = s.player.location;
	},

	onExit({ s }) {
		s.sawTarget = null;

		if (s.sawLoopSound) {
			s.sawLoopSound.stop();
			s.sawLoopSound = null;
		}
	},

	onTick({ s }) {
		if (s.fsm.currentTick > 0 && !s.isUsingItem) return StateName.SawFinish;
		if (!s.revState.consumeRev(1)) return StateName.SawFinish;

		const target = s.sawTarget;
		if (!target || !isValidSawTarget(target)) return StateName.SawFinish;

		const isTargetPlayer = target instanceof mc.Player;
		if (isTargetPlayer && s.fsm.currentTick >= 20) return StateName.SawFinish;

		if (s.fsm.currentTick % 8 === 0) {
			s.sawLoopSound = s.dimension.playSound(
				"slasher.slasher.saw.loop",
				getFaceFrontLocation(s.player),
				{
					volume: 1.3,
					pitch: randomFloat(1, 1.01),
				},
			);
		}

		if (s.fsm.currentTick % 2 === 0) {
			s.dimension.playSound("slasher.slasher.thud", getFaceFrontLocation(s.player), {
				volume: 0.3,
				pitch: 1.05,
			});

			applyCameraShake(s.player, 0.08, 0.15, "rotational");
		}

		let damaged = false;
		try {
			s.player.teleport(s.sawAttackerLockAt, { facingLocation: target.location });
			target.teleport(s.sawTargetLockAt, { facingLocation: s.player.location });

			const damage = isTargetPlayer ? 0.5 : 1.25;
			damaged = target.applyDamage(damage, {
				cause: mc.EntityDamageCause.override,
				damagingEntity: s.player,
			});
		} catch {}

		if (!damaged || !isValidSawTarget(target)) return StateName.SawFinish;
	},
};

export const SawFinishState: SlasherState = {
	name: StateName.SawFinish,

	onEnter({ s }) {
		s.dimension.playSound("slasher.slasher.saw.finish", getFaceFrontLocation(s.player), {
			volume: 1.4,
			pitch: randomFloat(0.95, 1.05),
		});

		s.player.startItemCooldown("slasher_saw_finish", 2);
	},

	onTick({ s }) {
		if (s.fsm.currentTick >= 10) return StateName.Idle;
	},
};
