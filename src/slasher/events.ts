import * as mc from "@minecraft/server";

// handle invincible ticks
mc.world.beforeEvents.entityHurt.subscribe(
	(ev) => {
		if (!(ev.hurtEntity instanceof mc.Player)) return;
		if (ev.damageSource.cause !== mc.EntityDamageCause.fall) return;
		if (!ev.hurtEntity.getItemCooldown("slasher_invincible")) return;

		ev.cancel = true;
	},
	{ entityFilter: { type: "minecraft:player" } },
);

// cancel vanilla attack damage of slasher
mc.world.beforeEvents.entityHurt.subscribe((ev) => {
	if (ev.damageSource.cause !== mc.EntityDamageCause.entityAttack) return;

	const attacker = ev.damageSource.damagingEntity;
	if (!attacker || !(attacker instanceof mc.Player)) return;

	const attackerItem = attacker
		?.getComponent(mc.EntityComponentTypes.Equippable)
		?.getEquipment(mc.EquipmentSlot.Mainhand);

	if (attackerItem?.typeId === "slasher:slasher") {
		ev.cancel = true;
	}
});
