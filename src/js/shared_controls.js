var getCritRate = window.getCritRate;

var zeroBPButNotStatus = ["Electro Ball", "Metal Burst", "Endeavor", "Bide",
     "Seismic Toss", "Punishment", "Flail", "Reversal", "Gyro Ball", "Magnitude", "Heat Crash",
      "Heavy Slam", "Present", "Natural Gift", "Beat Up", "Fissure", "Guillotine", "Horn Drill", "Super Fang",
      "Low Kick", "Sheer Cold", "Final Gambit", "Mirror Coat", "Nature's Madness", "Psywave", "Night Shade", "Dragon Rage",
      "Sonic Boom", "Spit Up", "Trump Card", "Grass Knot", "Wring Out", "Nature Power", "Pain Split", "Return"
];

if (!Array.prototype.indexOf) {
	Array.prototype.indexOf = function (searchElement, fromIndex) { // eslint-disable-line no-extend-native
		var k;
		if (this == null) {
			throw new TypeError('"this" equals null or n is undefined');
		}
		var O = Object(this);
		var len = O.length >>> 0;
		if (len === 0) {
			return -1;
		}
		var n = +fromIndex || 0;
		if (Math.abs(n) === Infinity) {
			n = 0;
		}
		if (n >= len) {
			return -1;
		}
		k = Math.max(n >= 0 ? n : len - Math.abs(n), 0);
		while (k < len) {
			if (k in O && O[k] === searchElement) {
				return k;
			}
			k++;
		}
		return -1;
	};
}

function startsWith(string, target) {
	return (string || '').slice(0, target.length) === target;
}

var LEGACY_STATS_RBY = ["hp", "at", "df", "sl", "sp"];
var LEGACY_STATS_GSC = ["hp", "at", "df", "sa", "sd", "sp"];
var LEGACY_STATS = [[], LEGACY_STATS_RBY, LEGACY_STATS_GSC, LEGACY_STATS_GSC, LEGACY_STATS_GSC, LEGACY_STATS_GSC, LEGACY_STATS_GSC, LEGACY_STATS_GSC, LEGACY_STATS_GSC, LEGACY_STATS_GSC];
var HIDDEN_POWER_REGEX = /Hidden Power (\w*)/;

var CALC_STATUS = {
	'Healthy': '',
	'Paralyzed': 'par',
	'Poisoned': 'psn',
	'Badly Poisoned': 'tox',
	'Burned': 'brn',
	'Asleep': 'slp',
	'Frozen': 'frz'
};

function legacyStatToStat(st) {
	switch (st) {
		case 'hp':
			return "hp";
		case 'at':
			return "atk";
		case 'df':
			return "def";
		case 'sa':
			return "spa";
		case 'sd':
			return "spd";
		case 'sp':
			return "spe";
		case 'sl':
			return "spc";
	}
}

// input field validation
var bounds = {
	"level": [0, 100],
	"base": [1, 255],
	"evs": [0, 252],
	"ivs": [0, 31],
	"dvs": [0, 15],
	"move-bp": [0, 65535]
};
for (var bounded in bounds) {
	attachValidation(bounded, bounds[bounded][0], bounds[bounded][1]);
}
function attachValidation(clazz, min, max) {
	$("." + clazz).keyup(function () {
		validate($(this), min, max);
	});
}
function validate(obj, min, max) {
	obj.val(Math.max(min, Math.min(max, ~~obj.val())));
}

$("input:radio[name='format']").change(function () {
	var gameType = $("input:radio[name='format']:checked").val();
	if (gameType === 'Singles') {
		$("input:checkbox[name='ruin']:checked").prop("checked", false);
	}
	$(".format-specific." + gameType.toLowerCase()).each(function () {
		if ($(this).hasClass("gen-specific") && !$(this).hasClass("g" + gen)) {
			return;
		}
		$(this).show();
	});
	$(".format-specific").not("." + gameType.toLowerCase()).hide();
});

// auto-calc stats and current HP on change
$(".level").keyup(function () {
	var poke = $(this).closest(".poke-info");
	calcHP(poke);
	calcStats(poke);
});
$(".nature").bind("keyup change", function () {
	calcStats($(this).closest(".poke-info"));
});
$(".hp .base, .hp .evs, .hp .ivs").bind("keyup change", function () {
	calcHP($(this).closest(".poke-info"));
});
$(".at .base, .at .evs, .at .ivs").bind("keyup change", function () {
	calcStat($(this).closest(".poke-info"), 'at');
});
$(".df .base, .df .evs, .df .ivs").bind("keyup change", function () {
	calcStat($(this).closest(".poke-info"), 'df');
});
$(".sa .base, .sa .evs, .sa .ivs").bind("keyup change", function () {
	calcStat($(this).closest(".poke-info"), 'sa');
});
$(".sd .base, .sd .evs, .sd .ivs").bind("keyup change", function () {
	calcStat($(this).closest(".poke-info"), 'sd');
});
$(".sp .base, .sp .evs, .sp .ivs").bind("keyup change", function () {
	calcStat($(this).closest(".poke-info"), 'sp');
});
$(".sl .base").keyup(function () {
	calcStat($(this).closest(".poke-info"), 'sl');
});
$(".at .dvs").keyup(function () {
	var poke = $(this).closest(".poke-info");
	calcStat(poke, 'at');
	poke.find(".hp .dvs").val(getHPDVs(poke));
	calcHP(poke);
});
$(".df .dvs").keyup(function () {
	var poke = $(this).closest(".poke-info");
	calcStat(poke, 'df');
	poke.find(".hp .dvs").val(getHPDVs(poke));
	calcHP(poke);
});
$(".sa .dvs").keyup(function () {
	var poke = $(this).closest(".poke-info");
	calcStat(poke, 'sa');
	poke.find(".sd .dvs").val($(this).val());
	calcStat(poke, 'sd');
	poke.find(".hp .dvs").val(getHPDVs(poke));
	calcHP(poke);
});
$(".sp .dvs").keyup(function () {
	var poke = $(this).closest(".poke-info");
	calcStat(poke, 'sp');
	poke.find(".hp .dvs").val(getHPDVs(poke));
	calcHP(poke);
});
$(".sl .dvs").keyup(function () {
	var poke = $(this).closest(".poke-info");
	calcStat(poke, 'sl');
	poke.find(".hp .dvs").val(getHPDVs(poke));
	calcHP(poke);
});

function getHPDVs(poke) {
	return (~~poke.find(".at .dvs").val() % 2) * 8 +
		(~~poke.find(".df .dvs").val() % 2) * 4 +
		(~~poke.find(".sp .dvs").val() % 2) * 2 +
		(~~poke.find(gen === 1 ? ".sl .dvs" : ".sa .dvs").val() % 2);
}

function calcStats(poke) {
	for (var i = 0; i < LEGACY_STATS[gen].length; i++) {
		calcStat(poke, LEGACY_STATS[gen][i]);
	}
}

function hpPercentOf(current, max) {
	max = Number(max);
	current = Number(current);
	if (!(max > 0) || isNaN(current)) return 100;
	return Math.max(0, Math.min(100, 100 * current / max));
}
function currentHPFromPercent(percent, max) {
	return Math.round(Number(isNaN(percent) ? 100 : percent) * Number(max) / 100);
}
function calcCurrentHP(poke, max, percent, skipDraw) {
	var current = currentHPFromPercent(percent, max);
	poke.find(".current-hp").val(current);
	if (!skipDraw) drawHealthBar(poke, max, current);
	return current;
}
function calcPercentHP(poke, max, current, skipDraw) {
	var percent = Math.round(100 * Number(current) / Number(max));
	if (percent === 0 && current > 0) {
		percent = 1;
	} else if (percent === 100 && current < max) {
		percent = 99;
	}

	poke.find(".percent-hp").val(percent);
	if (!skipDraw) drawHealthBar(poke, max, current);
	return percent;
}
function drawHealthBar(poke, max, current) {
	var fillPercent = 100 * current / max;
	var fillColor = fillPercent > 50 ? "green" : fillPercent > 20 ? "yellow" : "red";

	var healthbar = poke.find(".hpbar");
	healthbar.addClass("hp-" + fillColor);
	var unwantedColors = ["green", "yellow", "red"];
	unwantedColors.splice(unwantedColors.indexOf(fillColor), 1);
	for (var i = 0; i < unwantedColors.length; i++) {
		healthbar.removeClass("hp-" + unwantedColors[i]);
	}
	healthbar.css("background", "linear-gradient(to right, " + fillColor + " " + fillPercent + "%, white 0%");
	updateHPFractions(poke, max);
}
var HP_FRACTION_DENOMINATORS = [32, 16, 8, 6, 4, 3, 2];

function computeHPFraction(hp, denominator) {
	return Math.floor(Number(hp) / denominator);
}

function updateHPFractions(poke, max) {
	var parts = [];
	for (var i = 0; i < HP_FRACTION_DENOMINATORS.length; i++) {
		var denominator = HP_FRACTION_DENOMINATORS[i];
		parts.push('<span class="hp-fraction">' +
			'<span class="hp-fraction-label">1/' + denominator + ':</span> ' +
			'<b class="hp-fraction-value">' + computeHPFraction(max, denominator) + '</b>' +
			'</span>');
	}
	poke.find(".hp-fractions").html(parts.join(" "));
}
// TODO: these HP inputs should really be input type=number with min=0, step=1, constrained by max=maxHP or 100
$(".current-hp").on("focus", function () { $(this).select(); }).keyup(function () {
	var max = $(this).parent().children(".max-hp").text();
	validate($(this), 0, max);
	var current = $(this).val();
	calcPercentHP($(this).parent(), max, current);
});
$(".percent-hp").on("focus", function () { $(this).select(); }).keyup(function () {
	var max = $(this).parent().children(".max-hp").text();
	validate($(this), 0, 100);
	var percent = $(this).val();
	calcCurrentHP($(this).parent(), max, percent);
});

$(".ability").bind("keyup change", function () {
	$(this).closest(".poke-info").find(".move-hits").val($(this).val() === 'Skill Link' ? 5 : 3);

	var ability = $(this).closest(".poke-info").find(".ability").val();

	var TOGGLE_ABILITIES = ['Flash Fire', 'Intimidate', 'Minus', 'Plus', 'Slow Start', 'Unburden', 'Stakeout', 'Download'];

	if (TOGGLE_ABILITIES.indexOf(ability) >= 0) {
		$(this).closest(".poke-info").find(".abilityToggle").show();
	} else {
		$(this).closest(".poke-info").find(".abilityToggle").hide();
	}

	if (ability === "Supreme Overlord") {
		$(this).closest(".poke-info").find(".alliesFainted").show();
	} else {
		$(this).closest(".poke-info").find(".alliesFainted").val('0');
		$(this).closest(".poke-info").find(".alliesFainted").hide();
	}

	// TODO: Experimental ability change qol ?
	// thought about making download set +1 by changing your levers but decided against it, 
	// just adding download to existing calc ability toggles above.
});

$("#p1 .ability").bind("keyup change", function () {
	autosetWeather($(this).val(), 0);
	autosetTerrain($(this).val(), 0);
});

var lastManualWeather = "";
var lastAutoWeather = ["", ""];
function autosetWeather(ability, i) {
	var currentWeather = $("input:radio[name='weather']:checked").val();
	if (lastAutoWeather.indexOf(currentWeather) === -1) {
		lastManualWeather = currentWeather;
		lastAutoWeather[1 - i] = "";
	}
	switch (ability) {
		case "Drought":
		case "Orichalcum Pulse":
			lastAutoWeather[i] = "Sun";
			$("#sun").prop("checked", true);
			break;
		case "Drizzle":
			lastAutoWeather[i] = "Rain";
			$("#rain").prop("checked", true);
			break;
		case "Sand Stream":
			lastAutoWeather[i] = "Sand";
			$("#sand").prop("checked", true);
			break;
		case "Snow Warning":
			if (gen >= 9) {
				lastAutoWeather[i] = "Snow";
				$("#snow").prop("checked", true);
			} else {
				lastAutoWeather[i] = "Hail";
				$("#hail").prop("checked", true);
			}
			break;
		case "Desolate Land":
			lastAutoWeather[i] = "Harsh Sunshine";
			$("#harsh-sunshine").prop("checked", true);
			break;
		case "Primordial Sea":
			lastAutoWeather[i] = "Heavy Rain";
			$("#heavy-rain").prop("checked", true);
			break;
		case "Delta Stream":
			lastAutoWeather[i] = "Strong Winds";
			$("#strong-winds").prop("checked", true);
			break;
		default:
			break;
	}
}

var lastManualTerrain = "";
var lastAutoTerrain = ["", ""];
function autosetTerrain(ability, i) {
	var currentTerrain = $("input:checkbox[name='terrain']:checked").val() || "No terrain";
	if (lastAutoTerrain.indexOf(currentTerrain) === -1) {
		lastManualTerrain = currentTerrain;
		lastAutoTerrain[1 - i] = "";
	}
	// terrain input uses checkbox instead of radio, need to uncheck all first
	$("input:checkbox[name='terrain']:checked").prop("checked", false);
	switch (ability) {
		case "Electric Surge":
		case "Hadron Engine":
			lastAutoTerrain[i] = "Electric";
			$("#electric").prop("checked", true);
			break;
		case "Grassy Surge":
			lastAutoTerrain[i] = "Grassy";
			$("#grassy").prop("checked", true);
			break;
		case "Misty Surge":
			lastAutoTerrain[i] = "Misty";
			$("#misty").prop("checked", true);
			break;
		case "Psychic Surge":
			lastAutoTerrain[i] = "Psychic";
			$("#psychic").prop("checked", true);
			break;
		default:
			lastAutoTerrain[i] = "";
			var newTerrain = lastAutoTerrain[1 - i] !== "" ? lastAutoTerrain[1 - i] : lastManualTerrain;
			if ("No terrain" !== newTerrain) {
				$("input:checkbox[name='terrain'][value='" + newTerrain + "']").prop("checked", true);
			}
			break;
	}
}

$("#p1 .item").bind("keyup change", function () {
	autosetStatus("#p1", $(this).val());
});

var lastManualStatus = { "#p1": "Healthy" };
var lastAutoStatus = { "#p1": "Healthy" };
function autosetStatus(p, item) {
	var currentStatus = $(p + " .status").val();
	if (item === "Flame Orb") {
		lastAutoStatus[p] = "Burned";
		$(p + " .status").val("Burned");
		$(p + " .status").change();
	} else if (item === "Toxic Orb") {
		lastAutoStatus[p] = "Badly Poisoned";
		$(p + " .status").val("Badly Poisoned");
		$(p + " .status").change();
	}
}

$(".status").bind("keyup change", function () {
	if ($(this).val() === 'Badly Poisoned') {
		$(this).parent().children(".toxic-counter").show();
	} else {
		$(this).parent().children(".toxic-counter").hide();
	}
	refreshSideSprites($(this).closest(".poke-info").attr("id"));
});

var lockerMove = "";

function matchesAny(value, values) {
	return values.indexOf(value) !== -1;
}

function getOpposingPokeInfo(pokeInfo) {
	return pokeInfo.attr("id") === "p1" ? $("#p2") : $("#p1");
}

function formatCritRateValue(rate) {
	if (rate === null) return "";
	var percent = rate * 100;
	return percent % 1 === 0 ? percent.toFixed(0) : percent.toString();
}

function critRateLabelsVisible() {
	var $toggle = $("#showCritPercentages");
	return !$toggle.length || $toggle.is(":checked");
}

function critRateLabelHtml(labelId) {
	return '<span class="crit-rate" id="' + labelId + '">' +
		'<span class="crit-rate-value"></span><span class="crit-rate-sign">%</span></span>';
}

function ensureCritRateLabelStructure($label) {
	if (!$label.find(".crit-rate-value").length) {
		$label.html('<span class="crit-rate-value"></span><span class="crit-rate-sign">%</span>');
	}
}

function updateCritRateLabel(moveGroupObj, rate) {
	var idSuffix = moveGroupObj.children(".move-crit").attr("id").substr(4);
	updateCritRateLabelById(idSuffix, rate);
}

function updateCritRateLabelById(idSuffix, rate) {
	if (!critRateLabelsVisible()) return;
	var $label = $("#critRate" + idSuffix);
	if (!$label.length) return;
	ensureCritRateLabelStructure($label);
	var value = formatCritRateValue(rate);
	$label.find(".crit-rate-value").text(value);
	$label.toggle(value !== "");
}

function updateCritRateLabelsFromPokemon(p1, p2, p1field, p2field) {
	for (var i = 0; i < 4; i++) {
		updateCritRateLabelById("L" + (i + 1), getCritRate(p1, p2, p1field, p2field, i));
		updateCritRateLabelById("R" + (i + 1), getCritRate(p2, p1, p2field, p1field, i));
	}
}

function setCritCheckbox(moveGroupObj, checked, autoCrit) {
	var crit = moveGroupObj.children(".move-crit");
	crit.data("autoCrit", autoCrit);
	crit.prop("checked", checked).change();
}

function ensureCritRateLabels(showCritPercentages) {
	if (showCritPercentages) {
		$(".move-crit").each(function () {
			var idSuffix = this.id.substr(4);
			var labelId = "critRate" + idSuffix;
			if (!$("#" + labelId).length) {
				$(this).next(".crit-btn").after(critRateLabelHtml(labelId));
			}
		});
	} else {
		$(".crit-rate").remove();
	}
}

function populateCritRateLabels() {
	var p1info = $("#p1");
	var p2info = $("#p2");
	if (!p1info.length || !p2info.length) return;
	var p1 = createPokemon(p1info);
	var p2 = createPokemon(p2info);
	var p1field = createField();
	updateCritRateLabelsFromPokemon(p1, p2, p1field, p1field.clone().swap());
}

function refreshCritRateLabels() {
	var showCritPercentages = critRateLabelsVisible();
	$("body").toggleClass("show-crit-percentages", showCritPercentages);
	ensureCritRateLabels(showCritPercentages);
	if (showCritPercentages) {
		populateCritRateLabels();
	}
}

$(document).on("change", "#showCritPercentages", refreshCritRateLabels);

$(".crit-rate").on("click", function () {
	var suffix = this.id.substr(this.id.length - 2);
	var $crit = $("#crit" + suffix);
	$crit.click();
});

// auto-update move details on select
$(".move-selector").change(function () {
	var moveName = $(this).val();
	var move = moves[moveName] || moves['(No Move)'];
	var moveGroupObj = $(this).parent();
	moveGroupObj.children(".move-bp").val(moveName === 'Present' ? 40 : move.bp);
	var m = moveName.match(HIDDEN_POWER_REGEX);
	if (m) {
		var pokeObj = $(this).closest(".poke-info");
		var pokemon = createPokemon(pokeObj);
		var actual = calc.Stats.getHiddenPower(GENERATION, pokemon.ivs);
		if (actual.type !== m[1]) {
			var hpIVs = calc.Stats.getHiddenPowerIVs(GENERATION, m[1]);
			if (hpIVs && gen < 7) {
				for (var i = 0; i < LEGACY_STATS[gen].length; i++) {
					var legacyStat = LEGACY_STATS[gen][i];
					var stat = legacyStatToStat(legacyStat);
					pokeObj.find("." + legacyStat + " .ivs").val(hpIVs[stat] !== undefined ? hpIVs[stat] : 31);
					pokeObj.find("." + legacyStat + " .dvs").val(hpIVs[stat] !== undefined ? calc.Stats.IVToDV(hpIVs[stat]) : 15);
				}
				if (gen < 3) {
					var hpDV = calc.Stats.getHPDV({
						atk: pokeObj.find(".at .ivs").val(),
						def: pokeObj.find(".df .ivs").val(),
						spe: pokeObj.find(".sp .ivs").val(),
						spc: pokeObj.find(".sa .ivs").val()
					});
					pokeObj.find(".hp .ivs").val(calc.Stats.DVToIV(hpDV));
					pokeObj.find(".hp .dvs").val(hpDV);
				}
				pokeObj.change();
				moveGroupObj.children(".move-bp").val(gen >= 6 ? 60 : 70);
			}
		} else {
			moveGroupObj.children(".move-bp").val(actual.power);
		}
	} else if (gen >= 2 && gen <= 6 && HIDDEN_POWER_REGEX.test($(this).attr('data-prev'))) {
		// If this selector was previously Hidden Power but now isn't, reset all IVs/DVs to max.
		var pokeObj = $(this).closest(".poke-info");
		for (var i = 0; i < LEGACY_STATS[gen].length; i++) {
			var legacyStat = LEGACY_STATS[gen][i];
			pokeObj.find("." + legacyStat + " .ivs").val(31);
			pokeObj.find("." + legacyStat + " .dvs").val(15);
		}
	}
	$(this).attr('data-prev', moveName);
	moveGroupObj.children(".move-type").val(move.type);
	moveGroupObj.children(".move-cat").val(move.category);
	moveGroupObj.children(".move-crit").prop("checked", move.willCrit === true).change();

	var stat = move.category === 'Special' ? 'spa' : 'atk';
	var dropsStats =
		move.self && move.self.boosts && move.self.boosts[stat] && move.self.boosts[stat] < 0;
	if (Array.isArray(move.multihit)) {
		moveGroupObj.children(".stat-drops").hide();
		moveGroupObj.children(".move-hits").show();
		var pokemon = $(this).closest(".poke-info");
		var moveHits = (pokemon.find(".ability").val() === 'Skill Link') ? 5 : 3;
		moveGroupObj.children(".move-hits").val(moveHits);
	} else if (dropsStats) {
		moveGroupObj.children(".move-hits").hide();
		moveGroupObj.children(".stat-drops").show();
	} else {
		moveGroupObj.children(".move-hits").hide();
		moveGroupObj.children(".stat-drops").hide();
	}
	moveGroupObj.children(".move-z").prop("checked", false);
});

$(".item").change(function () {
	var itemName = $(this).val();
	var $metronomeControl = $(this).closest('.poke-info').find('.metronome');
	if (itemName === "Metronome") {
		$metronomeControl.show();
	} else {
		$metronomeControl.hide();
	}
});

$(document).on("change keyup", ".item", function () {
	refreshSideSprites($(this).closest(".poke-info").attr("id"));
});

function smogonAnalysis(pokemonName) {
	var generation = ["rb", "gs", "rs", "dp", "bw", "xy", "sm", "ss", "sv"][gen - 1];
	return "https://smogon.com/dex/" + generation + "/pokemon/" + pokemonName.toLowerCase() + "/";
}

function sortmons(a, b) {
	return parseInt(a.split("[")[1].split("]")[0]) - parseInt(b.split("[")[1].split("]")[0])
}

// reset every field-box value (weather, terrain, hazards, screens, rooms, etc.) to its default.
// the Single/Double picker is left alone when auto-detect doubles is on so that choice keeps
// deferring to auto-detect; otherwise it resets to Singles like any other field value.
function resetFieldOnTrainerChange() {
	var autoDetect = $("#auto-detect-doubles").is(":checked");
	$("#fieldInfo .calc-trigger").each(function () {
		if ($(this).attr("name") === "format") return;
		if (this.type === "checkbox") {
			this.checked = false;
		} else if (this.type === "radio") {
			this.checked = this.defaultChecked;
		}
	});
	if (!autoDetect) {
		$("#singles-format").prop("checked", true).trigger("change");
		updateSingleDoublesIcon();
	}
}

// GAUNTLETS
const GAUNTLETS = [
	["Team Aqua Grunt Museum #1", "Team Aqua Grunt Museum #2"],
	["Rich Boy Dawson", "School Kid Jerry & Johnson"],
	["Winstrate Victor", "Winstrate Victoria", "Winstrate Vivi", "Winstrate Vicky"],
	["Pokémaniac Steve", "Hiker Lucas", "Hiker Lenny", "Black Belt Nob", "Battle Girl Cyndy", "Psychic Marlene", "Collector Hector"],
	["Triathlete Julio", "Camper Ethan", "Picnicker Diana"],
	["Cool Trainer Gerald", "Kindler Keegan", "Kindler Axle"],
	["Psychic Kayla", "Black Belt Zander", "Team Aqua Grunt Mt Pyre #1", "Team Aqua Grunt Mt Pyre #2"],
	["Leader Tate", "Leader Liza"],
	["Team Magma Grunt Space Center #5", "Team Magma Grunt Space Center #6", "Team Magma Grunt Space Center #7"],
	["Team Aqua Grunt Seafloor Cavern #3", "Team Aqua Grunt Seafloor Cavern #4"],
	["Lady Brianna", "Lass Pearl"],
	["Lass Andrea & Connie", "Beauty Bridget"]
];

function positionInTwoDList(cri, li) {
	for (var i = 0; i < li.length; i++) {
		for (var s = 0; s < li[i].length; s++) {
			if (li[i][s] === cri) {
				return i;
			}
		}
	}
	return -1;
}

// the trainers shown together when "Show Gauntlets Together" is on, or null when the selected
// trainer isn't part of a gauntlet
var CURRENT_GAUNTLET_TRAINERS = null;
// every pok across the gauntlet, so next/previous trainer skips the whole gauntlet
var CURRENT_GAUNTLET_POKS = null;

function getGauntletTrainers(fullSetName) {
	if (!$("#showGauntlets").is(':checked')) return null;
	var key = positionInTwoDList(extractTrainerName(fullSetName).trim(), GAUNTLETS);
	return key === -1 ? null : GAUNTLETS[key];
}

// CURRENT_TRAINER / CURRENT_TRAINER_POKS always describe the selected trainer afterwards, even
// though a gauntlet needs get_trainer_poks to visit each of its trainers while building rows
function buildOppRosterHtml() {
	var opposingVal = $('input.opposing').val();
	var trainersMetadata = typeof TRAINER_METADATA !== 'undefined' ? TRAINER_METADATA : {};
	if (!CURRENT_GAUNTLET_TRAINERS) {
		CURRENT_GAUNTLET_POKS = null;
		var next_poks = CURRENT_TRAINER_POKS.sort(sortmons);
		return buildOppTrainerSlotHtml(next_poks, opposingVal, trainersMetadata[window.CURRENT_TRAINER]);
	}
	var selectedTrainer = window.CURRENT_TRAINER;
	var selectedPoks = CURRENT_TRAINER_POKS;
	var roster = { slot1: "", slot2: "" };
	CURRENT_GAUNTLET_POKS = [];
	CURRENT_GAUNTLET_TRAINERS.forEach(function (trainer) {
		var poks = get_trainer_poks('Mon (' + trainer + ')').sort(sortmons);
		CURRENT_TRAINER_POKS = poks;
		var rowHtml = buildOppTrainerSlotHtml(poks, opposingVal, trainersMetadata[window.CURRENT_TRAINER]);
		roster.slot1 += '<div class="gauntlet-row">' + rowHtml.slot1 + '</div>';
		roster.slot2 += '<div class="gauntlet-row">' + rowHtml.slot2 + '</div>';
		CURRENT_GAUNTLET_POKS = CURRENT_GAUNTLET_POKS.concat(poks);
	});
	CURRENT_TRAINER_POKS = selectedPoks;
	window.CURRENT_TRAINER = selectedTrainer;
	return roster;
}

// auto-update set details on select
$(".set-selector").change(function () {
	window.NO_CALC = true;
	var fullSetName = $(this).val();
	const opposingSelector = $(this).hasClass('opposing');
	if (opposingSelector) {
		topPokemonIcon(fullSetName, $("#p2mon")[0]);
		var prevTrainer = window.CURRENT_TRAINER;
		CURRENT_TRAINER_POKS = get_trainer_poks(fullSetName);
		var trainerChanged = window.CURRENT_TRAINER !== prevTrainer;
		if (trainerChanged && $("#auto-detect-doubles").is(":checked")) {
			applyAutoDetectDoubles();
		}
		if (trainerChanged && $("#reset-field-on-trainer-change").is(":checked")) {
			resetFieldOnTrainerChange();
		}
		var next_poks = CURRENT_TRAINER_POKS.sort(sortmons);
		// Imported/custom sets live in setdex (so they're searchable) but not in
		// TR_NAMES, so they have no trainer poks. Guard against the empty list so the
		// handler doesn't throw here and skip populating the mon's stats below.
		if (!window.pageInitializing && next_poks.length) {
			var trainerIndex = parseInt(next_poks[0].split("[")[1].split("]")[0]);
			if (!isNaN(trainerIndex)) localStorage.setItem("lasttimetrainer", trainerIndex);
		}

		if (trainerChanged) {
			clearPlayerTeamLockStates();
			CURRENT_GAUNTLET_TRAINERS = getGauntletTrainers(fullSetName);
			var slotHtml = buildOppRosterHtml();
			$('.trainer-pok-list-opposing').html(slotHtml.slot1);
			$('#opp-slot-2').html(slotHtml.slot2);
			updateOppPoksDraggability();
		}
		updateDoublesTypeLabel();
	} else {
		if (!window.pageInitializing && isPlayerTeamLockOn() && CURRENT_PLAYER_SET !== SKIP_PLAYER_TEAM_SAVE_SET) {
			savePlayerTeamState(CURRENT_PLAYER_SET);
		}
		topPokemonIcon(fullSetName, $("#p1mon")[0])
	}
	var setIndex = $(this).prop('title');
	var pokemonName = fullSetName.substring(0, fullSetName.indexOf(" ("));
	var setName = fullSetName.substring(fullSetName.indexOf("(") + 1, fullSetName.lastIndexOf(")"));
	var pokemon = pokedex[pokemonName];
	if (pokemon) {
		var pokeObj = $(this).closest(".poke-info");
		if (stickyMoves.getSelectedSide() === pokeObj.prop("id")) {
			stickyMoves.clearStickyMove();
		}
		pokeObj.find(".teraToggle").prop("checked", false);
		pokeObj.find(".analysis").attr("href", smogonAnalysis(pokemonName));
		pokeObj.find(".type1").val(pokemon.types[0]);
		pokeObj.find(".type2").val(pokemon.types[1]);
		pokeObj.find(".hp .base").val(pokemon.bs.hp);
		var i;
		for (i = 0; i < LEGACY_STATS[gen].length; i++) {
			pokeObj.find("." + LEGACY_STATS[gen][i] + " .base").val(pokemon.bs[LEGACY_STATS[gen][i]]);
		}
		pokeObj.find(".boost").val(0);
		pokeObj.find(".percent-hp").val(100);
		pokeObj.find(".status").val("Healthy");
		$(".status").change();
		var moveObj;
		var abilityObj = pokeObj.find(".ability");
		var itemObj = pokeObj.find(".item");
		var randset = $("#randoms").prop("checked") ? randdex[pokemonName] : undefined;
		var regSets = pokemonName in setdex && setName in setdex[pokemonName];

		if (randset) {
			var listItems = randdex[pokemonName].items ? randdex[pokemonName].items : [];
			var listAbilities = randdex[pokemonName].abilities ? randdex[pokemonName].abilities : [];
			if (gen >= 3) $(this).closest('.poke-info').find(".ability-pool").show();
			$(this).closest('.poke-info').find(".extraSetAbilities").text(listAbilities.join(', '));
			if (gen >= 2) $(this).closest('.poke-info').find(".item-pool").show();
			$(this).closest('.poke-info').find(".extraSetItems").text(listItems.join(', '));
			if (gen >= 9) {
				$(this).closest('.poke-info').find(".role-pool").show();
				$(this).closest('.poke-info').find(".tera-type-pool").show();
			}
			var listRoles = randdex[pokemonName].roles ? Object.keys(randdex[pokemonName].roles) : [];
			$(this).closest('.poke-info').find(".extraSetRoles").text(listRoles.join(', '));
			var listTeraTypes = [];
			if (randdex[pokemonName].roles) {
				for (var roleName in randdex[pokemonName].roles) {
					var role = randdex[pokemonName].roles[roleName];
					for (var q = 0; q < role.teraTypes.length; q++) {
						if (listTeraTypes.indexOf(role.teraTypes[q]) === -1) {
							listTeraTypes.push(role.teraTypes[q]);
						}
					}
				}
			}
			pokeObj.find(".teraType").val(listTeraTypes[0] || pokemon.types[0]);
			$(this).closest('.poke-info').find(".extraSetTeraTypes").text(listTeraTypes.join(', '));
		} else {
			$(this).closest('.poke-info').find(".ability-pool").hide();
			$(this).closest('.poke-info').find(".item-pool").hide();
			$(this).closest('.poke-info').find(".role-pool").hide();
			$(this).closest('.poke-info').find(".tera-type-pool").hide();
		}
		if (regSets || randset) {
			var set = regSets ? correctHiddenPower(setdex[pokemonName][setName]) : randset;
			if (setName == "Bug Maniac Jeffrey") {
				var tempMonName = `${pokemonName}`;
				if (setIndex == 790) { tempMonName += " "; }
				if (setIndex == 791) { tempMonName += "  "; }
				set = correctHiddenPower(setdex[tempMonName][setName]);
			}
			if (regSets) {
				pokeObj.find(".teraType").val(set.teraType || pokemon.types[0]);
			}
			pokeObj.find(".level").val(set.level);
			pokeObj.find(".hp .evs").val((set.evs && set.evs.hp !== undefined) ? set.evs.hp : 0);
			pokeObj.find(".hp .ivs").val((set.ivs && set.ivs.hp !== undefined) ? set.ivs.hp : 31);
			pokeObj.find(".hp .dvs").val((set.dvs && set.dvs.hp !== undefined) ? set.dvs.hp : 15);
			for (i = 0; i < LEGACY_STATS[gen].length; i++) {
				pokeObj.find("." + LEGACY_STATS[gen][i] + " .evs").val(
					(set.evs && set.evs[LEGACY_STATS[gen][i]] !== undefined) ?
						set.evs[LEGACY_STATS[gen][i]] : ($("#randoms").prop("checked") ? 84 : 0));
				pokeObj.find("." + LEGACY_STATS[gen][i] + " .ivs").val(
					(set.ivs && set.ivs[LEGACY_STATS[gen][i]] !== undefined) ? set.ivs[LEGACY_STATS[gen][i]] : 31);
				pokeObj.find("." + LEGACY_STATS[gen][i] + " .dvs").val(
					(set.dvs && set.dvs[LEGACY_STATS[gen][i]] !== undefined) ? set.dvs[LEGACY_STATS[gen][i]] : 15);
			}
			setSelectValueIfValid(pokeObj.find(".nature"), set.nature, "Hardy");
			var abilityFallback = (typeof pokemon.abilities !== "undefined") ? pokemon.abilities[0] : "";
			if ($("#randoms").prop("checked")) {
				setSelectValueIfValid(abilityObj, randset.abilities && randset.abilities[0], abilityFallback);
				setSelectValueIfValid(itemObj, randset.items && randset.items[0], "");
			} else {
				setSelectValueIfValid(abilityObj, set.ability, abilityFallback);
				setSelectValueIfValid(itemObj, set.item, "");
			}
			var setMoves = set.moves;
			if (randset) {
				if (gen < 9) {
					setMoves = randset.moves;
				} else {
					setMoves = [];
					for (var role in randset.roles) {
						for (var q = 0; q < randset.roles[role].moves.length; q++) {
							var moveName = randset.roles[role].moves[q];
							if (setMoves.indexOf(moveName) === -1) setMoves.push(moveName);
						}
					}
				}
			}
			var moves = selectMovesFromRandomOptions(setMoves);
			for (i = 0; i < 4; i++) {
				moveObj = pokeObj.find(".move" + (i + 1) + " select.move-selector");
				moveObj.attr('data-prev', moveObj.val());
				setSelectValueIfValid(moveObj, moves[i], "(No Move)");
				moveObj.change();
			}
			if (randset) {
				$(this).closest('.poke-info').find(".move-pool").show();
				$(this).closest('.poke-info').find(".extraSetMoves").html(formatMovePool(setMoves));
			}
		} else {
			pokeObj.find(".teraType").val(pokemon.types[0]);
			pokeObj.find(".level").val(100);
			pokeObj.find(".hp .evs").val(0);
			pokeObj.find(".hp .ivs").val(31);
			pokeObj.find(".hp .dvs").val(15);
			for (i = 0; i < LEGACY_STATS[gen].length; i++) {
				pokeObj.find("." + LEGACY_STATS[gen][i] + " .evs").val(0);
				pokeObj.find("." + LEGACY_STATS[gen][i] + " .ivs").val(31);
				pokeObj.find("." + LEGACY_STATS[gen][i] + " .dvs").val(15);
			}
			pokeObj.find(".nature").val("Hardy");
			setSelectValueIfValid(abilityObj, pokemon.ab, "");
			itemObj.val("");
			for (i = 0; i < 4; i++) {
				moveObj = pokeObj.find(".move" + (i + 1) + " select.move-selector");
				moveObj.attr('data-prev', moveObj.val());
				moveObj.val("(No Move)");
				moveObj.change();
			}
			if ($("#randoms").prop("checked")) {
				$(this).closest('.poke-info').find(".move-pool").hide();
			}
		}
		if (!$(this).hasClass('opposing')) {
			var ov = getOverrides()[pokemonName];
			if (ov) {
				if (ov.bs) {
					pokeObj.find(".hp .base").val(ov.bs.hp !== undefined ? ov.bs.hp : pokemon.bs.hp);
					for (i = 0; i < LEGACY_STATS_GSC.length; i++) {
						pokeObj.find("." + LEGACY_STATS_GSC[i] + " .base").val(
							ov.bs[LEGACY_STATS_GSC[i]] !== undefined ? ov.bs[LEGACY_STATS_GSC[i]] : pokemon.bs[LEGACY_STATS_GSC[i]]);
					}
				}
				if (ov.types) {
					pokeObj.find(".type1").val(ov.types[0] || "");
					pokeObj.find(".type2").val(ov.types[1] || "");
				}
			}
			overrideButtonVisibility();
		}
		if (typeof getSelectedTiers === "function") {
			var format = getSelectedTiers()[0];
			var is50lvl = startsWith(format, "VGC") || startsWith(format, "Battle Spot");
			if (format === "LC") pokeObj.find(".level").val(5);
			if (is50lvl) pokeObj.find(".level").val(50);
		}
		var formeObj = $(this).siblings().find(".forme").parent();
		itemObj.prop("disabled", false);
		var baseForme;
		if (pokemon.baseSpecies && pokemon.baseSpecies !== pokemon.name) {
			baseForme = pokedex[pokemon.baseSpecies];
		}
		if (pokemon.otherFormes) {
			showFormes(formeObj, pokemonName, pokemon, pokemonName);
		} else if (baseForme && baseForme.otherFormes) {
			showFormes(formeObj, pokemonName, baseForme, pokemon.baseSpecies);
		} else {
			formeObj.hide();
		}
		calcHP(pokeObj);
		calcStats(pokeObj);
		abilityObj.change();
		itemObj.change();
		if (!$(this).hasClass('opposing')) {
			if (!window.pageInitializing && isPlayerTeamLockOn() && isPlayerTeamSet(fullSetName)) {
				applyPlayerTeamState(PLAYER_TEAM_LOCK_STATES[fullSetName]);
			}
		}
		refreshCritRateLabels();
		if (pokemon.gender === "N") {
			pokeObj.find(".gender").parent().hide();
			pokeObj.find(".gender").val("");
		} else pokeObj.find(".gender").parent().show();
	}
	if (!$(this).hasClass('opposing')) {
		CURRENT_PLAYER_SET = fullSetName;
	}
	// Refresh after the form reflects the newly selected set (including item-driven status),
	// so color coding never runs against the previous mon's fields.
	refreshSideSprites(opposingSelector ? "p2" : "p1");
	colorCodeUpdate();
	window.NO_CALC = false;
});

function formatMovePool(moves) {
	var formatted = [];
	for (var i = 0; i < moves.length; i++) {
		formatted.push(isKnownDamagingMove(moves[i]) ? moves[i] : '<i>' + moves[i] + '</i>');
	}
	return formatted.join(', ');
}

function isKnownDamagingMove(move) {
	var m = GENERATION.moves.get(calc.toID(move));
	return m && (m.basePower || isNamed(m.name, ...zeroBPButNotStatus));
}

function selectMovesFromRandomOptions(moves) {
	var selected = [];

	var nonDamaging = [];
	for (var i = 0; i < moves.length; i++) {
		if (isKnownDamagingMove(moves[i])) {
			selected.push(moves[i]);
			if (selected.length >= 4) break;
		} else {
			nonDamaging.push(moves[i]);
		}
	}

	while (selected.length < 4 && nonDamaging.length) {
		selected.push(nonDamaging.pop());
	}

	return selected;
}

function showFormes(formeObj, pokemonName, pokemon, baseFormeName) {
	var formes = pokemon.otherFormes.slice();
	formes.unshift(baseFormeName);

	var defaultForme = formes.indexOf(pokemonName);
	if (defaultForme < 0) defaultForme = 0;

	var formeOptions = getSelectOptions(formes, false, defaultForme);
	formeObj.children("select").find("option").remove().end().append(formeOptions).change();
	formeObj.show();
}

function setSelectValueIfValid(select, value, fallback) {
	select.val(!value ? fallback : select.children("option[value='" + value + "']").length ? value : fallback);
}

// and the award for worst named function goes to...
function setSetName(setName, arrayOfNames) {
	for (var trainerName of arrayOfNames) {
		if (setName.includes(trainerName)) {
			return trainerName;
		}
	}
	return setName;
}

$(".forme").change(function () {
	var altForme = pokedex[$(this).val()],
		container = $(this).closest(".info-group").siblings(),
		fullSetName = container.find(".select2-chosen").first().text(),
		pokemonName = fullSetName.substring(0, fullSetName.indexOf(" (")),
		setName = fullSetName.substring(fullSetName.indexOf("(") + 1, fullSetName.lastIndexOf(")"));

	$(this).parent().siblings().find(".type1").val(altForme.types[0]);
	$(this).parent().siblings().find(".type2").val(altForme.types[1] ? altForme.types[1] : "");
	for (var i = 0; i < LEGACY_STATS[9].length; i++) {
		var baseStat = container.find("." + LEGACY_STATS[9][i]).find(".base");
		baseStat.val(altForme.bs[LEGACY_STATS[9][i]]);
		baseStat.keyup();
	}
	var isRandoms = $("#randoms").prop("checked");
	var pokemonSets = isRandoms ? randdex[pokemonName] : setdex[pokemonName];
	var chosenSet = pokemonSets && pokemonSets[setName];
	var greninjaSet = $(this).val().indexOf("Greninja") !== -1;
	var isAltForme = $(this).val() !== pokemonName;
	if (isAltForme && abilities.indexOf(altForme.ab) !== -1 && !greninjaSet) {
		container.find(".ability").val(altForme.ab);
	} else if (greninjaSet) {
		$(this).parent().find(".ability");
	} else if (chosenSet) {
		if (!isRandoms) {
			container.find(".abilities").val(chosenSet.ability);
		} else {
			container.find(".ability").val(chosenSet.abilities[0]);
		}
	}
	container.find(".ability").keyup();

	// probably unnessesary for good, leaves mega stones equipped
	// leaving commented out just in case
	/*
	if ($(this).val().indexOf("-Mega") !== -1 && $(this).val() !== "Rayquaza-Mega") {
		container.find(".item").val("").keyup();
	} else {
		container.find(".item").prop("disabled", false);
	} */
});

$("#p2 .forme").change(function(e) {
	if (!e.originalEvent) { return; }
	// jump to forme by clicking its icon
	var formeVal = $(this).val();
	var rosterIcon = $(".trainer-pok-list-opposing .right-side").filter(function () {
		return !$(this).attr("data-base-name") && $(this).attr("data-id").split(" (")[0] === formeVal;
	}).first();
	if (!rosterIcon.length) {
		rosterIcon = $(".trainer-pok-list-opposing .right-side").filter(function () {
			return $(this).attr("data-base-name") === formeVal;
		}).first();
	}
	if (rosterIcon.length) {
		rosterIcon.click();
		return;
	}
	topPokemonIcon(formeVal, $("#p2mon")[0]);
	var altForme = pokedex[$(this).val()];
	const container = $(this).closest(".info-group").siblings();
	const fullSetName = container.find(".select2-chosen").first().text();
	const pokemonName = fullSetName.substring(0, fullSetName.indexOf(" ("));
	var setName = fullSetName.substring(fullSetName.indexOf("(") + 1, fullSetName.lastIndexOf(")"));
	const options = $(this).children("option").map(function() { return $(this).text(); }).get();

	var isRandoms = $("#randoms").prop("checked");
	var pokemonSets = isRandoms ? randdex[pokemonName] : setdex[pokemonName];
	var chosenSet = pokemonSets && pokemonSets[setName];

	// console.log(setName); // DEBUG

	// overwrite ability if a mega has forme switched
	if (options.some(option => option.includes("-Mega"))) {
		if (setName.includes("Trainer Rival")) {
			setName = "Pokemon Trainer May";
		}

		setName = setSetName(setName, ["Magma Admin Tabitha", "Magma Leader Maxie",
			"Aqua Leader Archie", "Aqua Admin Shelly", "Aqua Admin Matt", "Winstrate Vito",
			"Magma Admin Courtney"
		]);
		
		// console.log(MEGA_BASE_ABILITIES[setName]); // DEBUG

		// if forme is != mega
		if ($(this).val().indexOf("-Mega") === -1) {
			var baseAbility = (MEGA_BASE_ABILITIES[setName] || {})[pokemonName.split("-Mega")[0]];
			container.find(".ability").val(baseAbility || altForme.ab || "");
		} else { // if mega form use mega ability
			var megaSets = setdex[pokemonName + "-Mega"];
			var megaSet = megaSets && megaSets[setName];
			container.find(".ability").val((megaSet || chosenSet || altForme).ability);
		}
	}
});

function correctHiddenPower(pokemon) {
	// After Gen 7 bottlecaps means you can have a HP without perfect IVs
	if (gen >= 7) return pokemon;

	// Convert the legacy stats table to a useful one, and also figure out if all are maxed
	var ivs = {};
	var maxed = true;
	for (var i = 0; i <= LEGACY_STATS[9].length; i++) {
		var s = LEGACY_STATS[9][i];
		var iv = ivs[legacyStatToStat(s)] = (pokemon.ivs && pokemon.ivs[s]) || 31;
		if (iv !== 31) maxed = false;
	}

	var expected = calc.Stats.getHiddenPower(GENERATION, ivs);
	for (var i = 0; i < pokemon.moves.length; i++) {
		var m = pokemon.moves[i].match(HIDDEN_POWER_REGEX);
		if (!m) continue;
		// The Pokemon has Hidden Power and is not maxed but the types don't match we don't
		// want to attempt to reconcile the user's IVs so instead just correct the HP type
		if (!maxed && expected.type !== m[1]) {
			pokemon.moves[i] = "Hidden Power " + expected.type;
		} else {
			// Otherwise, use the default preset hidden power IVs that PS would use
			var hpIVs = calc.Stats.getHiddenPowerIVs(GENERATION, m[1]);
			if (!hpIVs) continue; // some impossible type was specified, ignore

			pokemon.ivs = pokemon.ivs || { hp: 31, at: 31, df: 31, sa: 31, sd: 31, sp: 31 };
			pokemon.dvs = pokemon.dvs || { hp: 15, at: 15, df: 15, sa: 15, sd: 15, sp: 15 };
			for (var stat in hpIVs) {
				pokemon.ivs[calc.Stats.shortForm(stat)] = hpIVs[stat];
				pokemon.dvs[calc.Stats.shortForm(stat)] = calc.Stats.IVToDV(hpIVs[stat]);
			}
			if (gen < 3) {
				pokemon.dvs.hp = calc.Stats.getHPDV({
					atk: pokemon.ivs.at,
					def: pokemon.ivs.df,
					spe: pokemon.ivs.sp,
					spc: pokemon.ivs.sa
				});
				pokemon.ivs.hp = calc.Stats.DVToIV(pokemon.dvs.hp);
			}
		}
	}
	return pokemon;
}

// A pre-mega/pre-transform sprite calcs as its base forme, but the base forme's in-game
// ability is set-specific and is not the dex's first ability: Winstrate Vicky's Medicham
// holds Inner Focus until it mega-evolves, so taking Pure Power off the dex entry doubles
// its Attack and makes the base sprite hit like the mega. MEGA_BASE_ABILITIES is the source
// of truth; an unlisted mega falls back to the base species' dex ability, while Ash-Greninja
// has no distinct pre-transform ability (Battle Bond) and keeps the set's.
function baseFormeAbility(baseName, setName, formeName, fallbackAbility) {
	var trainerName = setName || "";
	if (trainerName.includes("Trainer Rival")) trainerName = "Pokemon Trainer May";
	var mbaKey = Object.keys(MEGA_BASE_ABILITIES).find(function (k) {
		return trainerName.includes(k);
	}) || trainerName;
	var mba = MEGA_BASE_ABILITIES[mbaKey] && MEGA_BASE_ABILITIES[mbaKey][baseName];
	if (mba) return mba;
	if (formeName && formeName.indexOf("-Mega") !== -1) {
		var dexAbility = pokedex[baseName] && pokedex[baseName].abilities && pokedex[baseName].abilities[0];
		if (dexAbility) return dexAbility;
	}
	return fallbackAbility || "";
}

function createPokemon(pokeInfo, nameOverride, critSource) {
	if (typeof pokeInfo === "string") { // in this case, pokeInfo is the id of an individual setOptions value whose moveset's tier matches the selected tier(s)
		var name = pokeInfo.substring(0, pokeInfo.indexOf(" ("));
		var setName = pokeInfo.substring(pokeInfo.indexOf("(") + 1, pokeInfo.lastIndexOf(")"));
		var isRandoms = $("#randoms").prop("checked");
		var set = isRandoms ? randdex[name] : setdex[name][setName];

		var ivs = {};
		var evs = {};
		for (var i = 0; i < LEGACY_STATS[gen].length; i++) {
			var legacyStat = LEGACY_STATS[gen][i];
			var stat = legacyStatToStat(legacyStat);

			ivs[stat] = (gen >= 3 && set.ivs && typeof set.ivs[legacyStat] !== "undefined") ? set.ivs[legacyStat] : 31;
			evs[stat] = (set.evs && typeof set.evs[legacyStat] !== "undefined") ? set.evs[legacyStat] : 0;
		}
		var moveNames = set.moves;
		if (isRandoms && gen >= 9) {
			moveNames = [];
			for (var role in set.roles) {
				for (var q = 0; q < set.roles[role].moves.length; q++) {
					var moveName = set.roles[role].moves[q];
					if (moveNames.indexOf(moveName) === -1) moveNames.push(moveName);
				}
			}
		}

		// Match what the set-selector form applies when this set is loaded: mega stones are
		// dropped on the base-form sprite, and Flame/Toxic Orb auto-set the holder's status.
		var resolvedAbility = nameOverride ? baseFormeAbility(nameOverride, setName, name, set.ability) : set.ability;
		var resolvedItem = set.item && typeof set.item !== "undefined" && (set.item === "Eviolite" || set.item.indexOf("ite") < 0) ? set.item : "";
		var autoStatus = resolvedItem === "Flame Orb" ? CALC_STATUS['Burned'] : resolvedItem === "Toxic Orb" ? CALC_STATUS['Badly Poisoned'] : "";

		var pokemonMoves = [];
		for (var i = 0; i < 4; i++) {
			var moveName = moveNames[i];
			var isCrit = critSource ? critSource.find('.move-crit').eq(i).prop('checked') : false;
			pokemonMoves.push(new calc.Move(gen, moves[moveName] ? moveName : "(No Move)", { ability: resolvedAbility, item: resolvedItem, isCrit: isCrit, }));
		}

		if (isRandoms) {
			pokemonMoves = pokemonMoves.filter(function (move) {
				return move.category !== "Status";
			});
		}

		return new calc.Pokemon(gen, nameOverride || name, {
			level: set.level,
			ability: resolvedAbility,
			abilityOn: false,
			item: resolvedItem,
			nature: set.nature,
			ivs: ivs,
			evs: evs,
			status: autoStatus,
			toxicCounter: autoStatus === CALC_STATUS['Badly Poisoned'] ? 1 : 0,
			moves: pokemonMoves
		});
	} else {
		var setName = pokeInfo.find("input.set-selector").val();
		var name;
		if (setName.indexOf("(") === -1) {
			name = setName;
		} else {
			var pokemonName = setName.substring(0, setName.indexOf(" ("));
			if (pokemonName.includes("Vivillon")) { pokemonName = "Vivillon"; }
			var species = pokedex[pokemonName];
			name = (species.otherFormes || (species.baseSpecies && species.baseSpecies !== pokemonName)) ? pokeInfo.find(".forme").val() : pokemonName;
		}

		var baseStats = {};
		var ivs = {};
		var evs = {};
		var boosts = {};
		for (var i = 0; i < LEGACY_STATS[gen].length; i++) {
			var stat = legacyStatToStat(LEGACY_STATS[gen][i]);
			baseStats[stat === 'spc' ? 'spa' : stat] = ~~pokeInfo.find("." + LEGACY_STATS[gen][i] + " .base").val();
			ivs[stat] = gen > 2 ? ~~pokeInfo.find("." + LEGACY_STATS[gen][i] + " .ivs").val() : ~~pokeInfo.find("." + LEGACY_STATS[gen][i] + " .dvs").val() * 2 + 1;
			evs[stat] = ~~pokeInfo.find("." + LEGACY_STATS[gen][i] + " .evs").val();
			boosts[stat] = ~~pokeInfo.find("." + LEGACY_STATS[gen][i] + " .boost").val();
		}
		if (gen === 1) baseStats.spd = baseStats.spa;

		var ability = pokeInfo.find(".ability").val();
		var item = pokeInfo.find(".item").val();
		var isDynamaxed = pokeInfo.find(".max").prop("checked");
		var teraType = pokeInfo.find(".teraToggle").is(":checked") ? pokeInfo.find(".teraType").val() : undefined;
		pokeInfo.isDynamaxed = isDynamaxed;
		calcHP(pokeInfo);
		var curHP = ~~pokeInfo.find(".current-hp").val();
		// FIXME the Pokemon constructor expects non-dynamaxed HP
		if (isDynamaxed) curHP = Math.floor(curHP / 2);
		var types = [pokeInfo.find(".type1").val(), pokeInfo.find(".type2").val()];
		var status = $("#statusR1").val();

		return new calc.Pokemon(gen, name, {
			level: ~~pokeInfo.find(".level").val(),
			ability: ability,
			abilityOn: pokeInfo.find(".abilityToggle").is(":checked"),
			item: item,
			gender: pokeInfo.find(".gender").is(":visible") ? getGender(pokeInfo.find(".gender").val()) : "N",
			nature: pokeInfo.find(".nature").val(),
			ivs: ivs,
			evs: evs,
			isDynamaxed: isDynamaxed,
			isSaltCure: pokeInfo.find(".saltcure").is(":checked"),
			alliesFainted: parseInt(pokeInfo.find(".alliesFainted").val()),
			teraType: teraType,
			boosts: boosts,
			curHP: curHP,
			status: CALC_STATUS[pokeInfo.find(".status").val()],
			toxicCounter: status === 'Badly Poisoned' ? ~~pokeInfo.find(".toxic-counter").val() : 0,
			moves: [
				getMoveDetails(pokeInfo.find(".move1"), name, ability, item, isDynamaxed),
				getMoveDetails(pokeInfo.find(".move2"), name, ability, item, isDynamaxed),
				getMoveDetails(pokeInfo.find(".move3"), name, ability, item, isDynamaxed),
				getMoveDetails(pokeInfo.find(".move4"), name, ability, item, isDynamaxed)
			],
			overrides: {
				baseStats: baseStats,
				types: types
			}
		});
	}
}

function getGender(gender) {
	if (!gender || gender === 'genderless' || gender === 'N') return 'N';
	if (gender.toLowerCase() === 'male' || gender === 'M') return 'M';
	return 'F';
}

function getMoveDetails(moveInfo, species, ability, item, useMax) {
	var moveName = moveInfo.find("select.move-selector").val();
	var isZMove = gen > 6 && moveInfo.find("input.move-z").prop("checked");
	var isCrit = moveInfo.find(".move-crit").prop("checked");
	var hits = +moveInfo.find(".move-hits").val();
	var timesUsed = +moveInfo.find(".stat-drops").val();
	var timesUsedWithMetronome = moveInfo.find(".metronome").is(':visible') ? +moveInfo.find(".metronome").val() : 1;
	var overrides = {
		basePower: +moveInfo.find(".move-bp").val(),
		type: moveInfo.find(".move-type").val()
	};
	if (gen >= 4) overrides.category = moveInfo.find(".move-cat").val();
	return new calc.Move(gen, moveName, {
		ability: ability, item: item, useZ: isZMove, species: species, isCrit: isCrit, hits: hits,
		timesUsed: timesUsed, timesUsedWithMetronome: timesUsedWithMetronome, overrides: overrides, useMax: useMax
	});
}

function createField() {
	var gameType = $("input:radio[name='format']:checked").val();
	var isBeadsOfRuin = $("#beads").prop("checked");
	var isTabletsOfRuin = $("#tablets").prop("checked");
	var isSwordOfRuin = $("#sword").prop("checked");
	var isVesselOfRuin = $("#vessel").prop("checked");
	var isMagicRoom = $("#magicroom").prop("checked");
	var isWonderRoom = $("#wonderroom").prop("checked");
	var isTrickRoom = $("#trickroom").prop("checked");
	var isGravity = $("#gravity").prop("checked");
	var isSR = [$("#srL").prop("checked"), $("#srR").prop("checked")];
	var weather;
	var spikes;
	if (gen === 2) {
		spikes = [$("#gscSpikesL").prop("checked") ? 1 : 0, $("#gscSpikesR").prop("checked") ? 1 : 0];
		weather = $("input:radio[name='gscWeather']:checked").val();
	} else {
		weather = $("input:radio[name='weather']:checked").val();
		spikes = [~~$("input:radio[name='spikesL']:checked").val(), ~~$("input:radio[name='spikesR']:checked").val()];
	}
	var tspikes = [~~$("input:radio[name='tspikesL']:checked").val(), ~~$("input:radio[name='tspikesR']:checked").val()]
	var steelsurge = [$("#steelsurgeL").prop("checked"), $("#steelsurgeR").prop("checked")];
	var vinelash = [$("#vinelashL").prop("checked"), $("#vinelashR").prop("checked")];
	var wildfire = [$("#wildfireL").prop("checked"), $("#wildfireR").prop("checked")];
	var cannonade = [$("#cannonadeL").prop("checked"), $("#cannonadeR").prop("checked")];
	var volcalith = [$("#volcalithL").prop("checked"), $("#volcalithR").prop("checked")];
	var terrain = ($("input:checkbox[name='terrain']:checked").val()) ? $("input:checkbox[name='terrain']:checked").val() : "";
	var isReflect = [$("#reflectL").prop("checked"), $("#reflectR").prop("checked")];
	var isLightScreen = [$("#lightScreenL").prop("checked"), $("#lightScreenR").prop("checked")];
	var isProtected = [$("#protectL").prop("checked"), $("#protectR").prop("checked")];
	var isSeeded = [$("#leechSeedL").prop("checked"), $("#leechSeedR").prop("checked")];
	var isForesight = [$("#foresightL").prop("checked"), $("#foresightR").prop("checked")];
	var isHelpingHand = [$("#helpingHandL").prop("checked"), $("#helpingHandR").prop("checked")];
	var isTailwind = [$("#tailwindL").prop("checked"), $("#tailwindR").prop("checked")];
	var isSubstitute = [$("#substituteL").prop("checked"), $("#substituteR").prop("checked")];
	var isFocusEnergy = [$("#focusEnergyL").prop("checked"), $("#focusEnergyR").prop("checked")];
	var isFlowerGift = [$("#flowerGiftL").prop("checked"), $("#flowerGiftR").prop("checked")];
	var isFriendGuard = [$("#friendGuardL").prop("checked"), $("#friendGuardR").prop("checked")];
	var isAuroraVeil = [$("#auroraVeilL").prop("checked"), $("#auroraVeilR").prop("checked")];
	var isBattery = [$("#batteryL").prop("checked"), $("#batteryR").prop("checked")];
	var isPowerSpot = [$("#powerSpotL").prop("checked"), $("#powerSpotR").prop("checked")];
	// TODO: support switching in as well!
	var isSwitchingOut = [$("#switchingL").prop("checked"), $("#switchingR").prop("checked")];

	var createSide = function (i) {
		return new calc.Side({
			spikes: spikes[i], tspikes: tspikes[i], isSR: isSR[i], steelsurge: steelsurge[i],
			vinelash: vinelash[i], wildfire: wildfire[i], cannonade: cannonade[i], volcalith: volcalith[i],
			isReflect: isReflect[i], isLightScreen: isLightScreen[i],
			isProtected: isProtected[i], isSeeded: isSeeded[i], isForesight: isForesight[i],
			isTailwind: isTailwind[i], isSubstitute: isSubstitute[i], isFocusEnergy: isFocusEnergy[i], isHelpingHand: isHelpingHand[i], isFlowerGift: isFlowerGift[i], isFriendGuard: isFriendGuard[i],
			isAuroraVeil: isAuroraVeil[i], isBattery: isBattery[i], isPowerSpot: isPowerSpot[i], isSwitching: isSwitchingOut[i] ? 'out' : undefined
		});
	};
	return new calc.Field({
		gameType: gameType, weather: weather, terrain: terrain,
		isMagicRoom: isMagicRoom, isWonderRoom: isWonderRoom, isTrickRoom: isTrickRoom, isGravity: isGravity,
		isBeadsOfRuin: isBeadsOfRuin, isTabletsOfRuin: isTabletsOfRuin,
		isSwordOfRuin: isSwordOfRuin, isVesselOfRuin: isVesselOfRuin,
		attackerSide: createSide(0), defenderSide: createSide(1)
	});
}

function calcHP(poke) {
	var total = calcStat(poke, "hp");
	var $maxHP = poke.find(".max-hp");

	var prevMaxHP = Number($maxHP.attr('data-prev')) || total;
	var $currentHP = poke.find(".current-hp");
	var prevCurrentHP = $currentHP.attr('data-set') ? Math.min(Number($currentHP.val()), prevMaxHP) : prevMaxHP;
	// NOTE: poke.find(".percent-hp").val() is a rounded value!
	var prevPercentHP = hpPercentOf(prevCurrentHP, prevMaxHP);

	$maxHP.text(total);
	$maxHP.attr('data-prev', total);

	var newCurrentHP = calcCurrentHP(poke, total, prevPercentHP);
	calcPercentHP(poke, total, newCurrentHP);

	$currentHP.attr('data-set', true);
}

function calcStat(poke, StatID) {
	var stat = poke.find("." + StatID);
	var base = ~~stat.find(".base").val();
	var level = ~~poke.find(".level").val();
	var nature, ivs, evs;
	if (gen < 3) {
		ivs = ~~stat.find(".dvs").val() * 2;
		evs = 252;
	} else {
		ivs = ~~stat.find(".ivs").val();
		evs = ~~stat.find(".evs").val();
		if (StatID !== "hp") nature = poke.find(".nature").val();
	}
	// Shedinja still has 1 max HP during the effect even if its Dynamax Level is maxed (DaWoblefet)
	var total = calc.calcStat(gen, legacyStatToStat(StatID), base, ivs, evs, level, nature);
	if (gen > 7 && StatID === "hp" && poke.isDynamaxed && total !== 1) {
		total *= 2;
	}
	stat.find(".total").text(total);
	return total;
}

var GENERATION = {
	'1': 1, 'rb': 1, 'rby': 1,
	'2': 2, 'gs': 2, 'gsc': 2,
	'3': 3, 'rs': 3, 'rse': 3, 'frlg': 3, 'adv': 3,
	'4': 4, 'dp': 4, 'dpp': 4, 'hgss': 4,
	'5': 5, 'bw': 5, 'bw2': 5, 'b2w2': 5,
	'6': 6, 'xy': 6, 'oras': 6,
	'7': 7, 'sm': 7, 'usm': 7, 'usum': 7,
	'8': 8, 'ss': 8,
	'9': 9, 'sv': 9
};

var SETDEX = [
	{},
	typeof SETDEX_RBY === 'undefined' ? {} : SETDEX_RBY,
	typeof SETDEX_GSC === 'undefined' ? {} : SETDEX_GSC,
	typeof SETDEX_ADV === 'undefined' ? {} : SETDEX_ADV,
	typeof SETDEX_DPP === 'undefined' ? {} : SETDEX_DPP,
	typeof SETDEX_BW === 'undefined' ? {} : SETDEX_BW,
	typeof SETDEX_XY === 'undefined' ? {} : SETDEX_XY,
	typeof SETDEX_SM === 'undefined' ? {} : SETDEX_SM,
	typeof SETDEX_SS === 'undefined' ? {} : SETDEX_SS,
	typeof SETDEX_SV === 'undefined' ? {} : SETDEX_SV,
];
var RANDDEX = [
	{},
	typeof GEN1RANDOMBATTLE === 'undefined' ? {} : GEN1RANDOMBATTLE,
	typeof GEN2RANDOMBATTLE === 'undefined' ? {} : GEN2RANDOMBATTLE,
	typeof GEN3RANDOMBATTLE === 'undefined' ? {} : GEN3RANDOMBATTLE,
	typeof GEN4RANDOMBATTLE === 'undefined' ? {} : GEN4RANDOMBATTLE,
	typeof GEN5RANDOMBATTLE === 'undefined' ? {} : GEN5RANDOMBATTLE,
	typeof GEN6RANDOMBATTLE === 'undefined' ? {} : GEN6RANDOMBATTLE,
	typeof GEN7RANDOMBATTLE === 'undefined' ? {} : GEN7RANDOMBATTLE,
	typeof GEN8RANDOMBATTLE === 'undefined' ? {} : GEN8RANDOMBATTLE,
	typeof GEN9RANDOMBATTLE === 'undefined' ? {} : GEN9RANDOMBATTLE,
];
var gen, genWasChanged, notation, pokedex, setdex, randdex, typeChart, moves, abilities, items, calcHP, calcStat, GENERATION;

TR_NAMES = get_trainer_names()

$(".gen").change(function () {
	/*eslint-disable */
	gen = ~~$(this).val() || 8;
	GENERATION = calc.Generations.get(gen);
	var params = new URLSearchParams(window.location.search);
	if (gen === 8) {
		params.delete('gen');
		params = '' + params;
		if (window.history && window.history.replaceState) {
			window.history.replaceState({}, document.title, window.location.pathname + (params.length ? '?' + params : ''));
		}
	} else {
		params.set('gen', gen);
		if (window.history && window.history.pushState) {
			params.sort();
			var path = window.location.pathname + '?' + params;
			window.history.pushState({}, document.title, path);
			gtag('config', 'UA-26211653-3', { 'page_path': path });
		}
	}
	genWasChanged = true;
	/* eslint-enable */
	// declaring these variables with var here makes z moves not work; TODO
	pokedex = calc.SPECIES[gen];
	setdex = SETDEX[gen];
	randdex = RANDDEX[gen];
	typeChart = calc.TYPE_CHART[gen];
	moves = calc.MOVES[gen];
	items = calc.ITEMS[gen];
	abilities = calc.ABILITIES[gen];
	clearField();
	$("#importedSets").prop("checked", false);
	loadDefaultLists();
	$(".gen-specific.g" + gen).show();
	$(".gen-specific").not(".g" + gen).hide();
	var typeOptions = getSelectOptions(Object.keys(typeChart));
	$("select.type1, select.move-type").find("option").remove().end().append(typeOptions);
	$("select.teraType").find("option").remove().end().append(getSelectOptions(Object.keys(typeChart).slice(1)));
	$("select.type2").find("option").remove().end().append("<option value=\"\">(none)</option>" + typeOptions);
	var moveOptions = getSelectOptions(Object.keys(moves), true);
	$("select.move-selector").find("option").remove().end().append(moveOptions);
	var abilityOptions = getSelectOptions(abilities, true);
	$("select.ability").find("option").remove().end().append("<option value=\"\">(other)</option>" + abilityOptions);
	var itemOptions = getSelectOptions(items, true);
	$("select.item").find("option").remove().end().append("<option value=\"\">(none)</option>" + itemOptions);

	$(".set-selector").val(getFirstValidSetOption().id);
	$(".set-selector").change();
});

function getFirstValidSetOption() {
	var sets = getSetOptions();
	// NB: The first set is never valid, so we start searching after it.
	for (var i = 1; i < sets.length; i++) {
		if (sets[i].id && sets[i].id.indexOf('(Blank Set)') === -1) return sets[i];
	}
	return undefined;
}

$(".notation").change(function () {
	notation = $(this).val();
});

function clearField() {
	$("#singles-format").prop("checked", true);
	$("#clear").prop("checked", true);
	$("#gscClear").prop("checked", true);
	$("#gravity").prop("checked", false);
	$("#srL").prop("checked", false);
	$("#srR").prop("checked", false);
	$("#spikesL0").prop("checked", true);
	$("#spikesR0").prop("checked", true);
	$("#gscSpikesL").prop("checked", false);
	$("#gscSpikesR").prop("checked", false);
	$("#steelsurgeL").prop("checked", false);
	$("#steelsurgeR").prop("checked", false);
	$("#vinelashL").prop("checked", false);
	$("#vinelashR").prop("checked", false);
	$("#wildfireL").prop("checked", false);
	$("#wildfireR").prop("checked", false);
	$("#cannonadeL").prop("checked", false);
	$("#cannonadeR").prop("checked", false);
	$("#volcalithL").prop("checked", false);
	$("#volcalithR").prop("checked", false);
	$("#reflectL").prop("checked", false);
	$("#reflectR").prop("checked", false);
	$("#lightScreenL").prop("checked", false);
	$("#lightScreenR").prop("checked", false);
	$("#protectL").prop("checked", false);
	$("#protectR").prop("checked", false);
	$("#leechSeedL").prop("checked", false);
	$("#leechSeedR").prop("checked", false);
	$("#foresightL").prop("checked", false);
	$("#foresightR").prop("checked", false);
	$("#helpingHandL").prop("checked", false);
	$("#helpingHandR").prop("checked", false);
	$("#tailwindL").prop("checked", false);
	$("#tailwindR").prop("checked", false);
	$("#friendGuardL").prop("checked", false);
	$("#friendGuardR").prop("checked", false);
	$("#auroraVeilL").prop("checked", false);
	$("#auroraVeilR").prop("checked", false);
	$("#batteryL").prop("checked", false);
	$("#batteryR").prop("checked", false);
	$("#switchingL").prop("checked", false);
	$("#switchingR").prop("checked", false);
	$("input:checkbox[name='terrain']").prop("checked", false);
}

function getSetOptions(sets) {
	var setsHolder = sets;
	if (setsHolder === undefined) {
		setsHolder = pokedex;
	}
	var pokeNames = Object.keys(setsHolder);
	pokeNames.sort();
	var setOptions = [];
	for (var i = 0; i < pokeNames.length; i++) {
		var pokeName = pokeNames[i];
		setOptions.push({
			pokemon: pokeName,
			text: pokeName
		});
		if ($("#randoms").prop("checked")) {
			if (pokeName in randdex) {
				setOptions.push({
					pokemon: pokeName,
					set: 'Randoms Set',
					text: pokeName + " (Randoms)",
					id: pokeName + " (Randoms)"
				});
			}
		} else {
			if (pokeName in setdex) {
				var setNames = Object.keys(setdex[pokeName]);
				for (var j = 0; j < setNames.length; j++) {
					var setName = setNames[j];
					setOptions.push({
						pokemon: pokeName,
						set: setName,
						text: pokeName + " (" + setName + ")",
						id: pokeName + " (" + setName + ")",
						isCustom: setdex[pokeName][setName].isCustomSet,
						nickname: setdex[pokeName][setName].nickname || ""
					});
				}
			}
			setOptions.push({
				pokemon: pokeName,
				set: "Blank Set",
				text: pokeName + " (Blank Set)",
				id: pokeName + " (Blank Set)"
			});
		}
	}
	return setOptions;
}

function getSelectOptions(arr, sort, defaultOption) {
	if (sort) {
		arr.sort();
	}
	var r = '';
	for (var i = 0; i < arr.length; i++) {
		r += '<option value="' + arr[i] + '" ' + (defaultOption === i ? 'selected' : '') + '>' + arr[i] + '</option>';
	}
	return r;
}
var stickyMoves = (function () {
	var lastClicked = 'resultMoveL1';
	$(".result-move").click(function () {
		if (this.id === lastClicked) {
			$(this).toggleClass("locked-move");
		} else {
			$('.locked-move').removeClass('locked-move');
		}
		lastClicked = this.id;
	});

	return {
		clearStickyMove: function () {
			lastClicked = null;
			$('.locked-move').removeClass('locked-move');
		},
		setSelectedMove: function (slot) {
			lastClicked = slot;
		},
		getSelectedSide: function () {
			if (lastClicked) {
				if (lastClicked.indexOf('resultMoveL') !== -1) {
					return 'p1';
				} else if (lastClicked.indexOf('resultMoveR') !== -1) {
					return 'p2';
				}
			}
			return null;
		}
	};
})();

function isPokeInfoGrounded(pokeInfo) {
	var teraType = pokeInfo.find(".teraToggle").is(":checked") ? pokeInfo.find(".teraType").val() : undefined;
	return $("#gravity").prop("checked") || (
		teraType ? teraType !== "Flying" : pokeInfo.find(".type1").val() !== "Flying" &&
			teraType ? teraType !== "Flying" : pokeInfo.find(".type2").val() !== "Flying" &&
			pokeInfo.find(".ability").val() !== "Levitate" &&
		pokeInfo.find(".item").val() !== "Air Balloon"
	);
}

function getTerrainEffects() {
	var className = $(this).prop("className");
	className = className.substring(0, className.indexOf(" "));
	switch (className) {
		case "type1":
		case "type2":
		case "teraType":
		case "teraToggle":
		case "item":
			var id = $(this).closest(".poke-info").prop("id");
			var terrainValue = $("input:checkbox[name='terrain']:checked").val();
			if (terrainValue === "Electric") {
				$("#" + id).find("[value='Asleep']").prop("disabled", isPokeInfoGrounded($("#" + id)));
			} else if (terrainValue === "Misty") {
				$("#" + id).find(".status").prop("disabled", isPokeInfoGrounded($("#" + id)));
			}
			break;
		case "ability":
			// with autoset, ability change may cause terrain change, need to consider both sides
			var terrainValue = $("input:checkbox[name='terrain']:checked").val();
			if (terrainValue === "Electric") {
				$("#p1").find(".status").prop("disabled", false);
				$("#p2").find(".status").prop("disabled", false);
				$("#p1").find("[value='Asleep']").prop("disabled", isPokeInfoGrounded($("#p1")));
				$("#p2").find("[value='Asleep']").prop("disabled", isPokeInfoGrounded($("#p2")));
			} else if (terrainValue === "Misty") {
				$("#p1").find(".status").prop("disabled", isPokeInfoGrounded($("#p1")));
				$("#p2").find(".status").prop("disabled", isPokeInfoGrounded($("#p2")));
			} else {
				$("#p1").find("[value='Asleep']").prop("disabled", false);
				$("#p1").find(".status").prop("disabled", false);
				$("#p2").find("[value='Asleep']").prop("disabled", false);
				$("#p2").find(".status").prop("disabled", false);
			}
			break;
		default:
			$("input:checkbox[name='terrain']").not(this).prop("checked", false);
			if ($(this).prop("checked") && $(this).val() === "Electric") {
				// need to enable status because it may be disabled by Misty Terrain before.
				$("#p1").find(".status").prop("disabled", false);
				$("#p2").find(".status").prop("disabled", false);
				$("#p1").find("[value='Asleep']").prop("disabled", isPokeInfoGrounded($("#p1")));
				$("#p2").find("[value='Asleep']").prop("disabled", isPokeInfoGrounded($("#p2")));
			} else if ($(this).prop("checked") && $(this).val() === "Misty") {
				$("#p1").find(".status").prop("disabled", isPokeInfoGrounded($("#p1")));
				$("#p2").find(".status").prop("disabled", isPokeInfoGrounded($("#p2")));
			} else {
				$("#p1").find("[value='Asleep']").prop("disabled", false);
				$("#p1").find(".status").prop("disabled", false);
				$("#p2").find("[value='Asleep']").prop("disabled", false);
				$("#p2").find(".status").prop("disabled", false);
			}
			break;
	}
}

function loadDefaultLists() {
    $(".set-selector").select2({
        formatResult: function (object) {
            if ($("#randoms").prop("checked")) {
                return object.pokemon;
            } else {
                return object.set ? ("&nbsp;&nbsp;&nbsp;" + object.set) : ("<b>" + object.text + "</b>");
            }
        },
        query: function (query) {
            var pageSize = 30;
            var results = [];
            var options = getSetOptions();
            for (var i = 0; i < options.length; i++) {
                var option = options[i];
                var pokeName = option.pokemon.toUpperCase();
                var setName = option.set ? option.set.toUpperCase() : "";
                var tokens = query.term ? query.term.toUpperCase().split(" ") : [];
                var matchesPoke = !tokens.length || tokens.every(function (term) {
                    return pokeName.indexOf(term) === 0 || pokeName.indexOf("-" + term) >= 0 || pokeName.indexOf(" " + term) >= 0;
                });
                var matchesSet = !!option.set && tokens.length && tokens.every(function (term) {
                    return setName.indexOf(term) === 0 || setName.indexOf("-" + term) >= 0 || setName.indexOf(" " + term) >= 0;
                });
                if (!query.term || matchesPoke || matchesSet) {
                    if ($("#randoms").prop("checked")) {
                        if (option.id) results.push(option);
                    } else {
                        results.push(option);
                    }
                }
            }
            // If searching, deduplicate by set name when matching by set (trainer/party), and pick the first mon (smallest index)
            if (query.term && !$("#randoms").prop("checked")) {
                var tokens = query.term.toUpperCase().split(" ");
                var bySetBest = {};
                var seenBestId = {};
                for (var r = 0; r < results.length; r++) {
                    var opt = results[r];
                    // Trim so leading-space duplicate keys (e.g. " Fisherman Darian") collapse into one search result.
                    var setNameUpper = opt.set ? opt.set.toUpperCase().trim() : "";
                    if (!opt.set || setNameUpper === "BLANK SET") continue; // don't dedupe headers or Blank Set
                    var matchesSet = tokens.every(function (term) {
                        return setNameUpper.indexOf(term) === 0 || setNameUpper.indexOf("-" + term) >= 0 || setNameUpper.indexOf(" " + term) >= 0;
                    });
                    if (!matchesSet) continue;
                    var idx = Infinity;
                    try {
                        if (window.setdex && setdex[opt.pokemon] && setdex[opt.pokemon][opt.set] && typeof setdex[opt.pokemon][opt.set].index !== 'undefined') {
                            idx = setdex[opt.pokemon][opt.set].index;
                        }
                    } catch (e) { /* ignore lookup issues */ }
                    if (!(setNameUpper in bySetBest) || idx < bySetBest[setNameUpper].idx) {
                        bySetBest[setNameUpper] = { idx: idx, option: opt };
                    }
                }
                if (Object.keys(bySetBest).length) {
                    var filtered = [];
                    var chosenIds = {};
                    for (var r2 = 0; r2 < results.length; r2++) {
                        var opt2 = results[r2];
                        if (opt2.set) {
                            var setUpper = opt2.set.toUpperCase().trim();
                            if (bySetBest[setUpper]) {
                                var bestOpt = bySetBest[setUpper].option;
                                if (!chosenIds[setUpper]) {
                                    filtered.push(bestOpt);
                                    chosenIds[setUpper] = true;
                                }
                                // skip additional entries for this set
                                continue;
                            }
                        }
                        // keep non-set matches and headers as-is
                        filtered.push(opt2);
                    }
                    results = filtered;
                }
            }
            query.callback({
                results: results.slice((query.page - 1) * pageSize, query.page * pageSize),
                more: results.length >= query.page * pageSize
            });
        },
        initSelection: function (element, callback) {
            callback(getFirstValidSetOption());
        }
    });
}

function allPokemon(selector) {
	var allSelector = "";
	for (var i = 0; i < $(".poke-info").length; i++) {
		if (i > 0) {
			allSelector += ", ";
		}
		allSelector += "#p" + (i + 1) + " " + selector;
	}
	return allSelector;
}

function loadCustomList(id) {
	$("#" + id + " .set-selector").select2({
		formatResult: function (set) {
			return (set.nickname ? set.pokemon + " (" + set.nickname + ")" : set.id);
		},
		query: function (query) {
			var pageSize = 30;
			var results = [];
			var options = getSetOptions();
			for (var i = 0; i < options.length; i++) {
				var option = options[i];
				var pokeName = option.pokemon.toUpperCase();
				var setName = option.set ? option.set.toUpperCase() : option.set;
				if (option.isCustom && option.set && (!query.term || query.term.toUpperCase().split(" ").every(function (term) {
					return pokeName.indexOf(term) === 0 || pokeName.indexOf("-" + term) >= 0 || pokeName.indexOf(" " + term) >= 0 || setName.indexOf(term) === 0 || setName.indexOf("-" + term) >= 0 || setName.indexOf(" " + term) >= 0;
				}))) {
					results.push(option);
				}
			}
			query.callback({
				results: results.slice((query.page - 1) * pageSize, query.page * pageSize),
				more: results.length >= query.page * pageSize
			});
		},
		initSelection: function (element, callback) {
			var data = "";
			callback(data);
		}
	});
}

function get_trainer_names() {
	var all_poks = SETDEX_SS
	var trainer_names = []

	for (const [pok_name, poks] of Object.entries(all_poks)) {
		var pok_tr_names = Object.keys(poks);
		var monName = pok_name;
		if (pok_name.includes("Vivillon")) { monName = "Vivillon"; }
		for (i in pok_tr_names) {
			var index = (poks[pok_tr_names[i]]["index"])
			var trainer_name = pok_tr_names[i]
			trainer_names.push(`[${index}]${monName} (${trainer_name})`)
		}
	}
	return trainer_names
}
// The Team and trash dropzones are scratch areas: a mon sitting there on reload goes back to
// the box it was last filed in, so only these two ids are ever persisted.
var BOX_CONTAINERS = ['box-poke-list', 'box-poke-list2'];
var TEAM_CONTAINERS = ['team-poke-list', 'team-slot-2'];

// Live battle state kept per player Team Pokemon while the Team lock button is on.
// Cleared whenever the opposing trainer changes.
var PLAYER_TEAM_LOCK_STATES = {};
var CURRENT_PLAYER_SET = null;
// Set while an imported set is being re-rendered so the lock doesn't save its stale fields back.
var SKIP_PLAYER_TEAM_SAVE_SET = null;

function isPlayerTeamLockOn() {
	return $("#lock-team-state-btn").hasClass("locked");
}

function isPlayerTeamSet(setId) {
	if (!setId) return false;
	for (var i = 0; i < TEAM_CONTAINERS.length; i++) {
		var container = document.getElementById(TEAM_CONTAINERS[i]);
		if (!container) continue;
		var mons = container.getElementsByClassName("trainer-pok");
		for (var j = 0; j < mons.length; j++) {
			if (mons[j].getAttribute("data-id") === setId) return true;
		}
	}
	return false;
}

function capturePlayerTeamState() {
	var $poke = $("#p1");
	var state = {
		boosts: [],
		statDrops: [],
		level: $poke.find(".level").val(),
		item: $poke.find(".item").val(),
		status: $poke.find(".status").val(),
		toxicCounter: $poke.find(".toxic-counter").val(),
		currentHp: $poke.find(".current-hp").val()
	};
	$poke.find(".boost").each(function () {
		state.boosts.push($(this).val());
	});
	$poke.find(".stat-drops").each(function () {
		state.statDrops.push($(this).val());
	});
	return state;
}

function applyPlayerTeamState(state) {
	if (!state) return;
	var $poke = $("#p1");
	if (state.level !== undefined) {
		$poke.find(".level").val(state.level);
		calcStats($poke);
		calcHP($poke);
	}
	$poke.find(".boost").each(function (i) {
		if (state.boosts[i] !== undefined) $(this).val(state.boosts[i]);
	});
	$poke.find(".stat-drops").each(function (i) {
		if (state.statDrops[i] !== undefined) $(this).val(state.statDrops[i]);
	});
	var $item = $poke.find(".item");
	$item.val(state.item || "");
	if ($item.val() === null) $item.val("");
	$item.trigger("change");
	$poke.find(".status").val(state.status || "Healthy").change();
	$poke.find(".toxic-counter").val(state.toxicCounter || "1");
	var max = Number($poke.find(".max-hp").text());
	var current = Number(state.currentHp);
	if (isNaN(current)) current = max;
	current = Math.max(0, Math.min(current, max));
	$poke.find(".current-hp").val(current);
	calcPercentHP($poke, max, current);
}

function savePlayerTeamState(setId) {
	if (!setId || !isPlayerTeamSet(setId)) return;
	PLAYER_TEAM_LOCK_STATES[setId] = capturePlayerTeamState();
}

function clearPlayerTeamLockStates() {
	PLAYER_TEAM_LOCK_STATES = {};
	refreshSideSprites("p1");
}

function untrackPlayerTeamState(setId) {
	if (!setId) return;
	delete PLAYER_TEAM_LOCK_STATES[setId];
	refreshSideSprites("p1");
}

function parseSetDataId(dataId) {
	if (!dataId) return null;
	var parenIdx = dataId.lastIndexOf(" (");
	return {
		name: parenIdx === -1 ? dataId : dataId.substring(0, parenIdx),
		setName: parenIdx === -1 ? "" : dataId.substring(parenIdx + 2, dataId.length - 1)
	};
}

function setFromSetDataId(dataId) {
	var ids = parseSetDataId(dataId);
	if (!ids) return null;
	if ($("#randoms").prop("checked")) {
		return typeof randdex !== "undefined" && randdex ? randdex[ids.name] : null;
	}
	var sets = typeof setdex !== "undefined" && setdex ? setdex[ids.name] : null;
	return sets && sets[ids.setName] ? sets[ids.setName] : null;
}

function playerItemOptionExists(item) {
	if (!item) return false;
	return $("#p1 .item option").filter(function () {
		return this.value === item;
	}).length > 0;
}

// Default locked state for a team mon that isn't currently loaded into #p1. Mirrors the set
// defaults applied by the .set-selector change handler: set level/item, healthy status (or the
// status an orb auto-applies), no boosts/drops, and the currently displayed mon's HP percentage
// applied to this mon's max HP so the first visit matches the calculator's normal carry-over.
function defaultPlayerTeamStateForSet(setId) {
	var state = {
		boosts: [],
		statDrops: [],
		level: "100",
		item: "",
		status: "Healthy",
		toxicCounter: "1",
		currentHp: undefined
	};
	var i;
	for (i = 0; i < $("#p1 .boost").length; i++) state.boosts.push("0");
	for (i = 0; i < $("#p1 .stat-drops").length; i++) state.statDrops.push("1");
	var ids = parseSetDataId(setId);
	var set = setFromSetDataId(setId);
	var isRandoms = $("#randoms").prop("checked");
	if (set) {
		if (set.level !== undefined) state.level = String(set.level);
		var item = isRandoms ? (set.items && set.items[0]) : set.item;
		state.item = playerItemOptionExists(item) ? item : "";
	}
	if (state.item === "Flame Orb") state.status = "Burned";
	else if (state.item === "Toxic Orb") state.status = "Badly Poisoned";
	if (set && ids && pokedex && pokedex[ids.name]) {
		var baseHp = pokedex[ids.name].bs.hp;
		var ov = typeof getOverrides === "function" ? getOverrides()[ids.name] : null;
		if (ov && ov.bs && ov.bs.hp !== undefined) baseHp = ov.bs.hp;
		var level = Math.floor(Number(state.level)) || 100;
		var iv = set.ivs && set.ivs.hp !== undefined ? set.ivs.hp : 31;
		var ev = set.evs && set.evs.hp !== undefined ? set.evs.hp : 0;
		var maxHp = calc.calcStat(gen, "hp", baseHp, iv, ev, level);
		// Read the displayed #p1 ratio directly. data-prev/data-set are calcHP's DOM
		// recalculation bookkeeping for the loaded mon, not the displayed HP state we're
		// carrying over to seed a different mon.
		var $p1 = $("#p1");
		var prevMax = Number($p1.find(".max-hp").text());
		var prevCurrent = Number($p1.find(".current-hp").val());
		if (maxHp > 0) {
			var percent = hpPercentOf(prevCurrent, prevMax);
			state.currentHp = currentHPFromPercent(percent, maxHp);
		}
	}
	return state;
}

// Seed a team mon's state as soon as it is in Team while lock is on, so the first visit uses its
// original values instead of calcHP carrying over the previous mon's HP percentage. The currently
// displayed mon captures its live form; every other team mon gets its set defaults.
function seedPlayerTeamLockStateForSet(setId) {
	if (!isPlayerTeamLockOn() || !setId || !isPlayerTeamSet(setId)) return false;
	if (PLAYER_TEAM_LOCK_STATES[setId]) return false;
	if (setId === $(".player").val()) {
		PLAYER_TEAM_LOCK_STATES[setId] = capturePlayerTeamState();
	} else {
		PLAYER_TEAM_LOCK_STATES[setId] = defaultPlayerTeamStateForSet(setId);
	}
	return true;
}

function seedPlayerTeamLockStates() {
	if (!isPlayerTeamLockOn()) return;
	var seeded = false;
	for (var i = 0; i < TEAM_CONTAINERS.length; i++) {
		var container = document.getElementById(TEAM_CONTAINERS[i]);
		if (!container) continue;
		var mons = container.getElementsByClassName("trainer-pok");
		for (var j = 0; j < mons.length; j++) {
			if (seedPlayerTeamLockStateForSet(mons[j].getAttribute("data-id"))) seeded = true;
		}
	}
	if (seeded) refreshSideSprites("p1");
}

// Imports replace set data, so locked battle state must not override the imported set. Clear the
// tracked state and re-render the selected team mon from its set; otherwise the stale fields are
// saved straight back into the lock state on the next team switch. Re-seed the team afterwards so
// first visits still use each mon's set defaults.
function resetPlayerTeamLockStateForImport() {
	if (!isPlayerTeamLockOn()) return;
	clearPlayerTeamLockStates();
	if (CURRENT_PLAYER_SET && isPlayerTeamSet(CURRENT_PLAYER_SET)) {
		SKIP_PLAYER_TEAM_SAVE_SET = CURRENT_PLAYER_SET;
		// Without a current HP the set render restores full HP instead of carrying over the stale percent.
		$('#p1 .current-hp').removeAttr('data-set');
		try {
			$('.player').change();
		} finally {
			SKIP_PLAYER_TEAM_SAVE_SET = null;
		}
	}
	seedPlayerTeamLockStates();
}

function addBoxed(poke) {
	var existing = document.getElementById(`${poke.name}${poke.nameProp}`);
	if (existing) {
		// Re-imports can change the set's item without rebuilding the box.
		setPokemonItemSprite(existing, poke.item);
		return
	}
	var newPoke = document.createElement("img");
	newPoke.id = `${poke.name}${poke.nameProp}`
	newPoke.className = "trainer-pok left-side";
	newPoke.src = getSrcImgPokemon(poke);
	newPoke.dataset.id = `${poke.name} (${poke.nameProp})`
	newPoke.addEventListener("dragstart", dragstart_handler);
	var containerId = BOX_CONTAINERS.includes(poke.containerId) ? poke.containerId : 'box-poke-list';
	document.getElementById(containerId).appendChild(newPoke);
	setPokemonItemSprite(newPoke, poke.item);
}

// Sets saved before boxIndex existed sort last, which leaves them in the insertion order they
// used to render in. A single drag or sort backfills the whole box, so the mix is short-lived.
function boxIndexOf(poke) {
	return typeof poke.boxIndex === 'number' ? poke.boxIndex : Number.MAX_SAFE_INTEGER;
}

function getSrcImgPokemon(poke) {
	//edge case
	if (!poke) {
		return
	}
	// Aegislash-Shield shares Aegislash's sprite. Otherwise URL-encode the name so chars like
	// '%' (Zygarde-10%), ':' (Type: Null) and spaces don't break the request.
	var spriteName = poke.name == "Aegislash-Shield" ? "Aegislash" : encodeURIComponent(poke.name);
	return `https://raw.githubusercontent.com/May8th1995/sprites/master/${spriteName}.png`
}

var ITEM_SPRITE_PATH = "calc/sprites/items/";

function itemSpriteId(itemName) {
	return itemName ? String(itemName).toLowerCase().replace(/[^a-z0-9]/g, "") : "";
}

// The item overlay lives next to the sprite inside a positioned wrapper. All DOM movement of
// Pokémon sprites must move the wrapper when there is one; itemless sprites stay bare imgs.
function spriteHost(node) {
	if (node && node.parentNode && node.parentNode.classList && node.parentNode.classList.contains("mon-sprite-wrap")) {
		return node.parentNode;
	}
	return node;
}

function ensureSpriteWrapper(img) {
	var parent = img.parentNode;
	if (parent && parent.classList && parent.classList.contains("mon-sprite-wrap")) return parent;
	var wrap = document.createElement("span");
	wrap.className = img.classList.contains("trainer-pok") ? "mon-sprite-wrap trainer-pok-wrap" : "mon-sprite-wrap";
	parent.insertBefore(wrap, img);
	wrap.appendChild(img);
	return wrap;
}

function setSpriteOverlay(img, overlayClass, src, title) {
	if (!img) return;
	var parent = img.parentNode;
	var overlay = parent && parent.classList && parent.classList.contains("mon-sprite-wrap")
		? parent.querySelector("." + overlayClass) : null;
	if (!src) {
		if (overlay) overlay.remove();
		return;
	}
	var wrap = ensureSpriteWrapper(img);
	if (!overlay) {
		overlay = document.createElement("img");
		overlay.className = overlayClass;
		overlay.alt = "";
		overlay.draggable = false;
		overlay.addEventListener("error", function () { this.remove(); });
		wrap.appendChild(overlay);
	}
	if (title) overlay.title = title;
	else overlay.removeAttribute("title");
	if (overlay.getAttribute("src") !== src) overlay.src = src;
}

function setPokemonItemSprite(img, itemName) {
	var itemId = itemSpriteId(itemName);
	setSpriteOverlay(img, "item-sprite", itemId ? ITEM_SPRITE_PATH + itemId + ".png" : "", itemName);
}

var STATUS_SPRITE_PATH = "calc/sprites/status/";

var STATUS_SPRITE_IDS = {
	"Poisoned": "poisoned",
	"Badly Poisoned": "toxic",
	"Burned": "burned",
	"Paralyzed": "paralyzed",
	"Asleep": "asleep",
	"Frozen": "frozen"
};

function statusSpriteId(statusName) {
	return statusName && STATUS_SPRITE_IDS[statusName] ? STATUS_SPRITE_IDS[statusName] : "";
}

function setPokemonStatusSprite(img, statusName) {
	var statusId = statusSpriteId(statusName);
	setSpriteOverlay(img, "status-sprite", statusId ? STATUS_SPRITE_PATH + statusId + ".png" : "", statusName);
}

function itemFromSetDataId(dataId) {
	var ids = parseSetDataId(dataId);
	if (!ids) return "";
	var sets = typeof setdex !== "undefined" && setdex ? setdex[ids.name] : null;
	var set = sets && sets[ids.setName];
	return set && set.item ? set.item : "";
}

function refreshTargetItemSprite(side, item) {
	if (!window.RangeCompare || !window.RangeCompare.targetSide || window.RangeCompare.targetSide !== side) return;
	setPokemonItemSprite(document.getElementById("targetSpr"), item);
}

function refreshTargetStatusSprite(side, status) {
	if (!window.RangeCompare || !window.RangeCompare.targetSide || window.RangeCompare.targetSide !== side) return;
	setPokemonStatusSprite(document.getElementById("targetSpr"), status);
}

var SIDE_SPRITE_CONFIG = {
	p1: {
		pokeSelector: "#p1",
		spriteId: "p1mon",
		selectedSelector: ".player",
		rosterSelector: ".trainer-pok.left-side",
		targetSide: "PLAYER",
		lockedStateForSet: function (set) {
			return isPlayerTeamLockOn() && PLAYER_TEAM_LOCK_STATES[set] ? PLAYER_TEAM_LOCK_STATES[set] : null;
		}
	},
	p2: {
		pokeSelector: "#p2",
		spriteId: "p2mon",
		selectedSelector: ".opposing",
		rosterSelector: ".trainer-pok.right-side",
		targetSide: "OPPONENT",
		lockedStateForSet: function () { return null; }
	}
};

function refreshSideSprites(side) {
	var config = SIDE_SPRITE_CONFIG[side];
	if (!config || !document.querySelector(config.pokeSelector)) return;
	var item = $(config.pokeSelector + " .item").val() || "";
	var status = $(config.pokeSelector + " .status").val() || "";
	setPokemonItemSprite(document.getElementById(config.spriteId), item);
	setPokemonStatusSprite(document.getElementById(config.spriteId), status);
	var selected = $(config.selectedSelector).val();
	$(config.rosterSelector).each(function () {
		var set = $(this).attr("data-id");
		if (!set) return;
		var locked = config.lockedStateForSet(set);
		var isSelected = set === selected;
		setPokemonItemSprite(this, isSelected ? item : locked ? locked.item : itemFromSetDataId(set));
		setPokemonStatusSprite(this, isSelected ? status : locked ? locked.status || "" : "");
	});
	refreshTargetItemSprite(config.targetSide, item);
	refreshTargetStatusSprite(config.targetSide, status);
}

function extractTrainerName(monAndTrainer) {
	var start = monAndTrainer.indexOf("(") + 1;
	var end = monAndTrainer.lastIndexOf(")");
	return monAndTrainer.substring(start, end);
}

function get_trainer_poks(trainer_name) {
	// Duplicate mons of the same species under one trainer are keyed with leading
	// spaces in the setdex (e.g. "Fisherman Darian" / " Fisherman Darian") so the
	// keys stay unique. Trim when grouping so they all land in the same fight.
	var true_name = extractTrainerName(trainer_name).trim();
	window.CURRENT_TRAINER = true_name;
	var matches = []
	for (i in TR_NAMES) {
		if (extractTrainerName(TR_NAMES[i]).trim() === true_name) {
			matches.push(TR_NAMES[i])
		}
	}
	return matches
}

function topPokemonIcon(fullname, node) {
	var mon = { name: fullname.split(" (")[0] };
	var src = getSrcImgPokemon(mon);
	node.src = src;
}

function isNamed(moveName, ...names) {
    return names.includes(moveName);
}

function hasMove(affectedMoves, aiMoves) {
	for (const move of affectedMoves) {
		if (isNamed(move, ...aiMoves)) { return true; }
	}
	return false;
}

function getMoveNames(side) {
	let moveNames = [];
	$(`#${side} .i-f-o-move div.move-selector a.select2-choice span.select2-chosen`).each(function() { moveNames.push($(this).text())}); // trust the process
	return moveNames;
}

function setAiOptionAndDisclaimVisibility(side) {
	let moveNames = getMoveNames(side);
	setAiOptionVisibility(moveNames);
	setDisclaimVisibility(moveNames);
}

function setAiOptionVisibility(moveNames) {
	// console.log(moveNames);
	hideAiOptions();
	
	// if Stealth Rocks, Spikes, Toxic Spikes, Sticky Web, Fake Out, Or Encore
	// first turn out checkbox needs made available
	if (hasMove(["Stealth Rock", "Spikes", "Toxic Spikes", "Sticky Web", "Fake Out", "Encore", "First Impression"], moveNames)) {
		showAiOptionsDiv();
		$("#firstTurnOutOpt").show();
	}

	// sucker punch
	if (isNamed("Sucker Punch", ...moveNames)) {
		showAiOptionsDiv();
		$("#suckerPunchOpt").show();
	}

	// self fainting moves
	if (hasMove(["Explosion", "Self-Destruct", "Misty Explosion", "Memento"], moveNames)) {
		if (!isNamed("Memento", ...moveNames)) {
			$("#playerLastMonOpt").show();
		}
		
		showAiOptionsDiv();
		$("#lastMonOpt").show();
	}

	// baton pass
	if (isNamed("Baton Pass", ...moveNames)) {
		showAiOptionsDiv();
		$("#lastMonOpt").show();
	}

	// player charmed or confused
	if (hasMove(["Thunder Wave", "Stun Spore", "Glare", "Nuzzle"], moveNames)) {
		showAiOptionsDiv();
		$("#playerCharmedOrConfusedOpt").show();
	}

	// imprison
	if (isNamed("Imprison", ...moveNames)) {
		showAiOptionsDiv();
		$("#imprisonOpt").show();
	}

	// taunt
	if (isNamed("Taunt", ...moveNames)) {
		showAiOptionsDiv();
		$("#tauntOpt").show();
	}

	// encore
	if (isNamed("Encore", ...moveNames)) {
		showAiOptionsDiv();
		$("#encoreOpt").show();
		$("#playerFirstTurnOutOpt").show();
	}

	if (isNamed("Magnet Rise", ...moveNames)) {
		showAiOptionsDiv();
		$("#magnetRiseOpt").show();
	}

	if (hasMove(["Smack Down", "Thousand Arrows"], moveNames)) {
		showAiOptionsDiv();
		$("#playerGroundedOpt").show();
	}

	if (hasMove(["Protect", "King's Shield", "Baneful Bunker", "Spiky Shield", "Detect", "Obstruct"], moveNames)) {
		showAiOptionsDiv();
		$("#firstTurnOutOpt").show();
		$("#protectIncentiveOpt").show();
		$("#protectDisincentiveOpt").show();
		$("#protectLastOpt").show();
		$("#protectLastTwoOpt").show();
	}	
}

function setDisclaimVisibility(moveNames) {
	hideDisclaimers();

	// doubles
	if ($('#doubles-format:checked').val() !== undefined) {
		showDisclaimers();
		$("#doublesDisclaim").show();
	}

	// flame charge
	if (isNamed("Flame Charge", ...moveNames)) {
		showDisclaimers();
		$("#flameChargeDisclaim").show();
	}

	// sleep talk
	if (isNamed("Sleep Talk", ...moveNames)) {
		showDisclaimers();
		$("#sleepTalkDisclaim").show();
	}

	// shore up
	if (isNamed("Shore Up", ...moveNames)) {
		showDisclaimers();
		$("#shoreUpDisclaim").show();
	}

	// triple axel
	if (isNamed("Triple Axel", ...moveNames)) {
		showDisclaimers();
		$("#tripleAxelDisclaim").show();
	}

	if (isNamed("Psywave", ...moveNames)) {
		showDisclaimers();
		$("#psywaveDisclaim").show();
	}

	if (isNamed("Magnet Rise", ...moveNames)) {
		showDisclaimers();
		$("#magnetRiseDisclaim").show();
	}

	if (isNamed("Scary Face", ...moveNames)) {
		showDisclaimers();
		$("#scaryFaceDisclaim").show();
	}
}

$(document).on('click', '.right-side', function () {
	var prevNoCalc = window.NO_CALC;
	window.NO_CALC = true;
	var set = $(this).attr('data-id');
	var baseName = $(this).attr('data-base-name');
	$('.opposing').val(set);
	$('input.opposing').prop('title', $(this).prop('title').split("]")[0].slice(1));
	$('.opposing').change();
	topPokemonIcon(baseName ? baseName + " (" + set.substring(set.indexOf("(") + 1) : set, $("#p2mon")[0])
	var displayName = baseName ? baseName + " (" + set.substring(set.indexOf("(") + 1) : set;
	$('.opposing').siblings('.select2-container').find('.select2-chosen').text(displayName);
	setAiOptionAndDisclaimVisibility('p2');
	if (baseName) {
		var basePokemon = pokedex[baseName];
		var pokeObj = $('.opposing').closest(".poke-info");
		if (basePokemon) {
			pokeObj.find(".type1").val(basePokemon.types[0]);
			pokeObj.find(".type2").val(basePokemon.types[1]);
			pokeObj.find(".hp .base").val(basePokemon.bs.hp);
			for (var si = 0; si < LEGACY_STATS[gen].length; si++) {
				pokeObj.find("." + LEGACY_STATS[gen][si] + " .base").val(basePokemon.bs[LEGACY_STATS[gen][si]]);
			}
			calcHP(pokeObj);
			calcStats(pokeObj);
		}
		var trainerName = set.substring(set.indexOf("(") + 1, set.lastIndexOf(")"));
		var baseAbility = baseFormeAbility(baseName, trainerName, set.split(" (")[0],
			pokeObj.find(".ability").val());
		pokeObj.find("select.forme").val(baseName);
		pokeObj.find(".ability").val(baseAbility).keyup();
	}
	colorCodeUpdate();
	window.NO_CALC = prevNoCalc;
	if (!prevNoCalc && typeof performCalculations === 'function') performCalculations();
})

// Copy Pokemon 1's currently-configured set (live item/ability/moves/EVs/IVs/nature/tera)
// into the opposing team grid as a session-only sprite. The set is registered in the
// in-memory `setdex` (not persisted to SETDEX_* / localStorage) so the sprite resolves on
// click and in calcs, and is wiped on reload or trainer change like any non-roster mon.
$(document).on('click', '#copy-player-to-opp', function () {
	var src = $("#p1");
	var setName = src.find("input.set-selector").val();
	if (!setName) { alert("Select a Pokémon 1 set to copy first."); return; }

	// Resolve the live species name, forme/mega-aware (mirrors createPokemon).
	var name;
	if (setName.indexOf("(") === -1) {
		name = setName;
	} else {
		var pokemonName = setName.substring(0, setName.indexOf(" ("));
		if (pokemonName.includes("Vivillon")) pokemonName = "Vivillon";
		var species = pokedex[pokemonName];
		name = (species && (species.otherFormes || (species.baseSpecies && species.baseSpecies !== pokemonName)))
			? src.find(".forme").val() : pokemonName;
	}

	// Read the live set straight from the #p1 fields (legacy-keyed, matching setdex shape).
	var evs = {}, ivs = {};
	for (var i = 0; i < LEGACY_STATS[gen].length; i++) {
		var ls = LEGACY_STATS[gen][i];
		evs[ls] = ~~src.find("." + ls + " .evs").val();
		ivs[ls] = ~~src.find("." + ls + " .ivs").val();
	}
	var moves = [];
	for (i = 0; i < 4; i++) {
		moves.push(src.find(".move" + (i + 1) + " select.move-selector").val() || "(No Move)");
	}
	var setObj = {
		level: ~~src.find(".level").val() || 100,
		nature: src.find(".nature").val(),
		ability: src.find(".ability").val(),
		item: src.find(".item").val(),
		teraType: src.find(".teraType").val(),
		evs: evs,
		ivs: ivs,
		moves: moves
	};

	// Key the set by the current trainer so the sprite's parsed trainer name still matches
	// the loaded roster — clicking the copy then isn't seen as a trainer change, so the grid
	// isn't rebuilt/wiped. On collision (same species copied again, or the real trainer
	// already runs it) append trailing spaces: that keeps the setdex key unique while the
	// trimmed name still resolves to the trainer, mirroring the leading-space convention
	// get_trainer_poks already uses for duplicate mons.
	var trainer = window.CURRENT_TRAINER || "Copied";
	var setKey = trainer;
	if (!setdex[name]) setdex[name] = {};
	while (setdex[name][setKey]) setKey += " ";
	setdex[name][setKey] = setObj;
	var dataId = name + " (" + setKey + ")";

	// Single sprite for the copied mon exactly as configured. Unlike roster mons (which show
	// a pre-mega base sprite that mega-evolves), a copied mega/Ash form should appear as that
	// form itself — so no data-base-name and no separate base sprite.
	var pokName = name;
	if (pokName.includes("Vivillon")) pokName = "Vivillon";
	var spriteBase = "https://raw.githubusercontent.com/May8th1995/sprites/master/";
	var imgHtml = `<img class="trainer-pok right-side" src="${spriteBase}${encodeURIComponent(pokName)}.png" data-id="${dataId}" data-copied="1" title="[0]${dataId}">`;

	$('.trainer-pok-list-opposing').append(imgHtml);
	refreshSideSprites("p2");
	colorCodeUpdateOpposing();
	updateOppPoksDraggability();
});

// Remove every copied player's Pokémon from the opposing team (slot 1 and slot 2),
// along with the session-only setdex entries the copy handler created.
$(document).on('click', '#remove-player-mons-from-opp', function () {
	var $copied = $('img.trainer-pok.right-side[data-copied="1"]');
	if (!$copied.length) return;

	var selected = $('.opposing').val();
	var removedSelected = false;
	$copied.each(function () {
		var dataId = $(this).attr('data-id') || '';
		if (dataId === selected) removedSelected = true;
		var parenIdx = dataId.indexOf(' (');
		if (parenIdx !== -1) {
			var speciesName = dataId.substring(0, parenIdx);
			var setKey = dataId.substring(parenIdx + 2, dataId.length - 1);
			if (setdex[speciesName]) {
				delete setdex[speciesName][setKey];
				if (!Object.keys(setdex[speciesName]).length) delete setdex[speciesName];
			}
		}
		$(this).remove();
	});

	if (removedSelected) {
		var $next = $('img.trainer-pok.right-side').first();
		if ($next.length) {
			$next.trigger('click');
		} else {
			var fallback = $('#p1 input.set-selector').val();
			if (fallback) {
				$('.opposing').val(fallback);
				$('.opposing').change();
				$('.opposing .select2-chosen').text(fallback);
			}
		}
	}
	refreshSideSprites("p2");
	colorCodeUpdateOpposing();
	updateOppPoksDraggability();
});

$(document).on('click', '.left-side', function () {
	var set = $(this).attr('data-id');
	topPokemonIcon(set, $("#p1mon")[0])
	$('.player').val(set);
	$('.player').change();
	$('.player .select2-chosen').text(set);
	colorCodeUpdatePlayerTop();
	colorCodeUpdateOpposingTop();
})

$(document).on('change', '#p2 .i-f-o-move select.move-selector', function () {
	setAiOptionAndDisclaimVisibility('p2');
})

$(document).on('change', '#p1, #fieldInfo, #p2', function() {
	setDisclaimVisibility(getMoveNames('p2'), );
})

//select first mon of the box when loading



function selectFirstMon() {
	var pMons = document.getElementsByClassName("trainer-pok left-side");
	let set = pMons[i].getAttribute("data-id");
	$('.player').val(set);
	$('.player').change();
	$('.player .select2-chosen').text(set);
}

function selectTrainer(value) {
	localStorage.setItem("lasttimetrainer", value);
	all_poks = SETDEX_SS;

	var prevNoCalc = window.NO_CALC;
	window.NO_CALC = true;

	// if ai option for display 

	for (const [pok_name, poks] of Object.entries(all_poks)) {
		var pok_tr_names = Object.keys(poks)
		var monName = pok_name;
		if (pok_name.includes("Vivillon")) { monName = "Vivillon"; }
		for (i in pok_tr_names) {
			var index = (poks[pok_tr_names[i]]["index"])
			if (index == value) {
				var set = `${monName} (${pok_tr_names[i]})`;
				$('.opposing').val(set);
				$('.opposing').change();
				$('.opposing .select2-chosen').text(set);
			}
		}
	}
	window.NO_CALC = prevNoCalc;
	if (!prevNoCalc && typeof performCalculations === 'function') performCalculations();
}

function trainerIndexes() {
	var poks = CURRENT_GAUNTLET_POKS || CURRENT_TRAINER_POKS;
	if (!poks || !poks.length) return null;
	var indexes = poks.map(function(p) {
		return parseInt(p.split("[")[1].split("]")[0]);
	}).filter(function(n) { return !isNaN(n); });
	return indexes.length ? indexes : null;
}

function nextTrainer() {
	var indexes = trainerIndexes();
	if (!indexes) return;
	selectTrainer(Math.max.apply(null, indexes) + 1);
}

function previousTrainer() {
	var indexes = trainerIndexes();
	if (!indexes) return;
	var lastPokOfPrevTrainer = Math.min.apply(null, indexes) - 1;
	var trainerName = null;
	for (var i = 0; i < TR_NAMES.length; i++) {
		var idx = parseInt(TR_NAMES[i].split("[")[1].split("]")[0]);
		if (idx === lastPokOfPrevTrainer) {
			trainerName = extractTrainerName(TR_NAMES[i]).trim();
			break;
		}
	}
	if (!trainerName) return;
	var firstIndex = Infinity;
	for (var i = 0; i < TR_NAMES.length; i++) {
		if (extractTrainerName(TR_NAMES[i]).trim() === trainerName) {
			var idx = parseInt(TR_NAMES[i].split("[")[1].split("]")[0]);
			if (idx < firstIndex) firstIndex = idx;
		}
	}
	if (firstIndex === Infinity) return;
	selectTrainer(firstIndex);
}

function resetTrainer() {
	if (confirm(`Are you sure you want to reset? This will clear all imported sets and change your current trainer back to Younger Calvin. This cannot be undone.`)){
		selectTrainer(1);
		localStorage.removeItem("customsets");
		$(allPokemon("#importedSetsOptions")).hide();
		loadDefaultLists();
		for (let zone of document.getElementsByClassName("dropzone")){
			zone.innerHTML="";
		}
	}
	
}


function HideShowCCSettings(){
	$('#show-cc')[0].toggleAttribute("hidden");
	$('#hide-cc')[0].toggleAttribute("hidden");
	$('#refr-cc')[0].toggleAttribute("hidden");
	$('#info-cc')[0].toggleAttribute("hidden");
	$('#cc-sets')[0].toggleAttribute("hidden");
}

function colorCodeUpdate(){
	var speCheck = document.getElementById("cc-spe-border").checked;
	var ohkoCheck = document.getElementById("cc-ohko-color").checked;
	if (!speCheck && !ohkoCheck){
		return
	}
	var savedDamageResults = damageResults;
	var pMons = document.getElementsByClassName("trainer-pok left-side");
	// i calc here to alleviate some calculation
	var p2info = $("#p2");
	var p2 = createPokemon(p2info);
	var selectedPlayer = $(".player").val();
	var p1monEl = document.getElementById("p1mon");
	var selectedPlayerIcon = p1monEl ? p1monEl.src : "";
	for (let i = 0; i < pMons.length; i++) {
		let set = pMons[i].getAttribute("data-id");
		// The selected mon carries live form state (manual status, boosts, current HP, etc.)
		// that its setdex entry does not; reuse the form so its sprite matches the header.
		let isSelected = set === selectedPlayer && pMons[i].src === selectedPlayerIcon;
		let p1info = isSelected ? $("#p1") : set;
		let idColor = calculationsColors(p1info, p2);
		if (speCheck && ohkoCheck){
			pMons[i].className = `trainer-pok left-side mon-speed-${idColor.speed} mon-dmg-${idColor.code}`;
		}
		else if (speCheck){
			pMons[i].className = `trainer-pok left-side mon-speed-${idColor.speed}`;
		}
		else if (ohkoCheck){
			pMons[i].className = `trainer-pok left-side mon-dmg-${idColor.code}`;
		}
	}
	damageResults = savedDamageResults;
	colorCodeUpdatePlayerTop();
	colorCodeUpdateOpposingTop();
	colorCodeUpdateOpposing();
}

function colorCodeUpdatePlayerTop(){
	var speCheck = document.getElementById("cc-spe-border").checked;
	var ohkoCheck = document.getElementById("cc-ohko-color").checked;
	if (!speCheck && !ohkoCheck) return;
	var p1mon = document.getElementById("p1mon");
	if (!p1mon) return;
	var colorCodeMonHeader = document.getElementById("colorCodeMonHeader");
	if (colorCodeMonHeader && !colorCodeMonHeader.checked) {
		p1mon.className = "";
		return;
	}
	var savedDamageResults = damageResults;
	var p2 = createPokemon($("#p2"));
	var idColor = calculationsColors($("#p1"), p2);
	if (speCheck && ohkoCheck){
		p1mon.className = `mon-speed-${idColor.speed} mon-dmg-${idColor.code}`;
	}
	else if (speCheck){
		p1mon.className = `mon-speed-${idColor.speed}`;
	}
	else if (ohkoCheck){
		p1mon.className = `mon-dmg-${idColor.code}`;
	}
	damageResults = savedDamageResults;
}

function colorCodeUpdateOpposingTop(){
	var speCheck = document.getElementById("cc-spe-border").checked;
	var ohkoCheck = document.getElementById("cc-ohko-color").checked;
	var oppCheck = document.getElementById("cc-opp-color").checked;
	if (!oppCheck || (!speCheck && !ohkoCheck)) return;
	var p2mon = document.getElementById("p2mon");
	if (!p2mon) return;
	var savedDamageResults = damageResults;
	var playerPok = createPokemon($("#p1"));
	var idColor = calculationsColors($("#p2"), playerPok, null, true);
	if (speCheck && ohkoCheck){
		p2mon.className = `mon-speed-${idColor.speed} mon-dmg-${idColor.code}`;
	} else if (speCheck){
		p2mon.className = `mon-speed-${idColor.speed}`;
	} else if (ohkoCheck){
		p2mon.className = `mon-dmg-${idColor.code}`;
	}
	damageResults = savedDamageResults;
}

function colorCodeUpdateOpposing(){
	var speCheck = document.getElementById("cc-spe-border").checked;
	var ohkoCheck = document.getElementById("cc-ohko-color").checked;
	var oppCheck = document.getElementById("cc-opp-color").checked;
	if (!oppCheck || (!speCheck && !ohkoCheck)){
		return;
	}
	var oppMons = document.getElementsByClassName("trainer-pok right-side");
	if (oppMons.length === 0) return;
	var savedDamageResults = damageResults;
	// Pre-create player pokemon from form once (works for custom sets too).
	// Pass as p2 so each opposing mon is p1 — this gives colors/speed from the
	// opposing mon's perspective: speed "F" = opposing is faster (cyan), code "4"
	// = player OHKOs the opposing mon (red = it's in danger), matching player-side
	// semantics where red = the pokemon with the border is in danger.
	var playerPok = createPokemon($("#p1"));
	var selectedOpponent = $(".opposing").val();
	var p2monEl = document.getElementById("p2mon");
	var selectedOpponentIcon = p2monEl ? p2monEl.src : "";
	for (let i = 0; i < oppMons.length; i++) {
		let set = oppMons[i].getAttribute("data-id");
		if (!set) continue;
		let baseName = oppMons[i].getAttribute("data-base-name");
		// The selected opposing mon's live form (status, boosts, current HP, etc.) is what
		// the damage calc uses, so color its sprite from the form rather than the setdex entry.
		// Match the icon too: base/mega pairs share a data-id but represent different formes.
		let isSelected = set === selectedOpponent && oppMons[i].src === selectedOpponentIcon;
		let p1info = isSelected ? $("#p2") : set;
		let idColor = calculationsColors(p1info, playerPok, baseName, true);
		if (speCheck && ohkoCheck){
			oppMons[i].className = `trainer-pok right-side mon-speed-${idColor.speed} mon-dmg-${idColor.code}`;
		}
		else if (speCheck){
			oppMons[i].className = `trainer-pok right-side mon-speed-${idColor.speed}`;
		}
		else if (ohkoCheck){
			oppMons[i].className = `trainer-pok right-side mon-dmg-${idColor.code}`;
		}
	}
	damageResults = savedDamageResults;
}

function showColorCodes(){
	colorCodeUpdate();
	HideShowCCSettings();
}

function refreshColorCode(){
	colorCodeUpdate();
}

function hideColorCodes(){
	HideShowCCSettings();
}

function toggleInfoColorCode(){
	document.getElementById("info-cc-field").toggleAttribute("hidden");
}

function TrashPokemon() {
	var maybeMultiple = document.getElementById("trash-box").getElementsByClassName("trainer-pok");
	if (maybeMultiple.length == 0){
		return; //nothing to delete
	}
	var numberPKM = maybeMultiple.length > 1 ? `${maybeMultiple.length} Pokemon(s)` : "this Pokemon"; 
	var yes = confirm(`do you really want to remove ${numberPKM}?`);
	if (!yes) {
		return;
	}
	var customSets = JSON.parse(localStorage.customsets);
	var length= maybeMultiple.length;
	for( let i = 0; i<length; i++){
		var pokeTrashed = maybeMultiple[i];
		var name = pokeTrashed.getAttribute("data-id").split(" (")[0];
		delete customSets[name];
	}
	document.getElementById("trash-box").innerHTML="";
	localStorage.setItem("customsets", JSON.stringify(customSets));
	$('#box-poke-list')[0].click();
	//switch to the next pokemon automatically
	
}
function RemoveAllPokemon() {
	document.getEle
}
function allowDrop(ev) {
	ev.preventDefault();
}

var pokeDragged = null;
function dragstart_handler(ev) {
	pokeDragged = ev.target;
}

function setFromPokeImg(customsets, pokeImg) {
	var dataId = pokeImg.dataset.id;
	var parenIdx = dataId.lastIndexOf(" (");
	var name = dataId.substring(0, parenIdx);
	var nameProp = dataId.substring(parenIdx + 2, dataId.length - 1);
	return customsets[name] && customsets[name][nameProp];
}

function storedBoxOf(customsets, pokeImg) {
	var host = spriteHost(pokeImg);
	var parentId = host.parentNode && host.parentNode.id;
	if (BOX_CONTAINERS.includes(parentId)) return parentId;
	var set = setFromPokeImg(customsets, pokeImg);
	return set && BOX_CONTAINERS.includes(set.containerId) ? set.containerId : BOX_CONTAINERS[0];
}

// Full membership of a box: the sprites sitting in it, plus the mons parked in Team or the trash
// that still belong to it, slotted back in at their saved index. Everything that belongs to the
// box takes part in the numbering, so a parked mon still has a place to come back to.
function boxMembers(customsets, containerId) {
	var all = Array.from(document.querySelectorAll(".trainer-pok.left-side"));
	var members = all.filter(function (img) {
		return spriteHost(img).parentNode.id === containerId;
	});
	var parked = all.filter(function (img) {
		return !BOX_CONTAINERS.includes(spriteHost(img).parentNode.id) && storedBoxOf(customsets, img) === containerId;
	});
	parked.sort(function (a, b) {
		return boxIndexOf(setFromPokeImg(customsets, a) || {}) - boxIndexOf(setFromPokeImg(customsets, b) || {});
	});
	parked.forEach(function (img) {
		var slot = boxIndexOf(setFromPokeImg(customsets, img) || {});
		members.splice(Math.min(slot, members.length), 0, img);
	});
	return members;
}

// Single writer for box placement: records which box each mon belongs to and where in that box,
// so a drag, a swap with a neighbour, either sort button and the return-to-box button all persist
// through the same path. `shouldReflow` decides which sprites are re-appended in the new order —
// a sprite it rejects keeps its place on screen and is only renumbered. Rosters for both boxes are
// taken before anything moves, so relocating a sprite can't change what the other box counts as
// parked halfway through.
function writeBoxOrder(orderMembers, shouldReflow) {
	if (!localStorage.customsets) return;
	var customsets = JSON.parse(localStorage.customsets);
	var rosters = BOX_CONTAINERS.map(function (containerId) {
		return orderMembers(customsets, containerId);
	});
	BOX_CONTAINERS.forEach(function (containerId, boxNumber) {
		var container = document.getElementById(containerId);
		if (!container) return;
		rosters[boxNumber].forEach(function (img, i) {
			var set = setFromPokeImg(customsets, img);
			if (set) {
				set.containerId = containerId;
				set.boxIndex = i;
			}
			if (shouldReflow && shouldReflow(img, container)) container.appendChild(spriteHost(img));
		});
	});
	localStorage.customsets = JSON.stringify(customsets);
}

function alreadyInBox(img, container) {
	return spriteHost(img).parentNode === container;
}

function saveBoxOrder() {
	writeBoxOrder(boxMembers);
}

// Sorting ranks every mon the boxes own, parked ones included, then only reflows the sprites that
// are actually in a box. A mon left in Team keeps its spot on screen but takes its sorted place on
// the next reload, as if it had been sorted along with the rest.
function sortBoxes(compare) {
	writeBoxOrder(function (customsets, containerId) {
		return boxMembers(customsets, containerId).sort(compare);
	}, alreadyInBox);
}

// Sends every mon sitting in Team back to the box it belongs to, dropped in at the slot it has
// been holding, so a team that was pulled out of a sorted box goes back sorted. Mons in the trash
// are left where they are: the trash is a pending deletion, not a parking spot.
function returnTeamToBox() {
	var teamMons = document.querySelectorAll('#team-poke-list .trainer-pok, #team-slot-2 .trainer-pok');
	for (var i = 0; i < teamMons.length; i++) {
		untrackPlayerTeamState(teamMons[i].dataset.id);
	}
	writeBoxOrder(boxMembers, function (img, container) {
		return alreadyInBox(img, container) || TEAM_CONTAINERS.includes(spriteHost(img).parentNode.id);
	});
}

function drop(ev) {
	ev.preventDefault();
	if (!pokeDragged) return;
	var draggedHost = spriteHost(pokeDragged);

	if (pokeDragged.classList.contains("right-side")) {
		if (ev.target.classList.contains("opp-slot-dropzone")) {
			draggedHost.parentNode.removeChild(draggedHost);
			ev.target.appendChild(draggedHost);
		} else if (ev.target.classList.contains("right-side") && ev.target !== pokeDragged) {
			var targetHost = spriteHost(ev.target);
			if (targetHost.parentNode == draggedHost.parentNode) {
				let prev1 = targetHost.previousSibling || targetHost;
				let prev2 = draggedHost.previousSibling || draggedHost;
				prev1.after(draggedHost);
				prev2.after(targetHost);
			} else {
				let prev1 = targetHost.previousSibling || targetHost;
				prev1.after(draggedHost);
			}
		}
		ev.target.classList.remove('over');
		return;
	}

	// Dropping into Team or the trash takes a mon out of its box without disturbing the mons left
	// behind, so only drops that land in a box are worth re-saving.
	var source = draggedHost.parentNode ? draggedHost.parentNode.id : null;
	var destination = null;
	if (ev.target.classList.contains("dropzone")) {
		draggedHost.parentNode.removeChild(draggedHost);
		ev.target.appendChild(draggedHost);
		destination = ev.target.id;
	}
	// if it's a pokemon
	else if(ev.target.classList.contains("left-side")) {
		var dropHost = spriteHost(ev.target);
		//And if a sibling switch them
		if(dropHost.parentNode == draggedHost.parentNode){
			let prev1 = dropHost.previousSibling || dropHost;
			let prev2 = draggedHost.previousSibling || draggedHost;

			prev1.after(draggedHost);
			prev2.after(dropHost);
		}
		//if not just append to the box it belongs
		else{
			let prev1 = dropHost.previousSibling || dropHost;
			prev1.after(draggedHost);
		}
		destination = dropHost.parentNode.id;
	}
	if (BOX_CONTAINERS.includes(destination)) saveBoxOrder();
	if (destination && TEAM_CONTAINERS.includes(source) && !TEAM_CONTAINERS.includes(destination)) {
		untrackPlayerTeamState(pokeDragged.dataset.id);
	}
	if (destination && TEAM_CONTAINERS.includes(destination) &&
		seedPlayerTeamLockStateForSet(pokeDragged.dataset.id)) {
		refreshSideSprites("p1");
	}
	ev.target.classList.remove('over');
}

function handleDragEnter(ev) {
	ev.target.classList.add('over');
}

function handleDragLeave(ev) {
	ev.target.classList.remove('over');
}

function SpeedBorderSetsChange(ev){
	var monImgs = document.getElementsByClassName("left-side");
	if (ev.target.checked){
		for (let monImg of monImgs){
			monImg.classList.remove("mon-speed-none")
		}
	}else{
		for (let monImg of monImgs){
			monImg.classList.add("mon-speed-none")
		}
	}
	var p1mon = document.getElementById("p1mon");
	if (p1mon){
		if (ev.target.checked){
			p1mon.classList.remove("mon-speed-none");
		}else{
			p1mon.classList.add("mon-speed-none");
		}
	}
	if (document.getElementById("cc-opp-color").checked){
		var oppImgs = document.getElementsByClassName("right-side");
		if (ev.target.checked){
			for (let monImg of oppImgs){
				monImg.classList.remove("mon-speed-none")
			}
		}else{
			for (let monImg of oppImgs){
				monImg.classList.add("mon-speed-none")
			}
		}
		var p2mon = document.getElementById("p2mon");
		if (p2mon){
			if (ev.target.checked){
				p2mon.classList.remove("mon-speed-none");
			}else{
				p2mon.classList.add("mon-speed-none");
			}
		}
	}
}

function ColorCodeSetsChange(ev){
	var monImgs = document.getElementsByClassName("left-side");
	if (ev.target.checked){
		for (let monImg of monImgs){
			monImg.classList.remove("mon-dmg-none")
		}
	}else{
		for (let monImg of monImgs){
			monImg.classList.add("mon-dmg-none")
		}
	}
	var p1mon = document.getElementById("p1mon");
	if (p1mon){
		if (ev.target.checked){
			p1mon.classList.remove("mon-dmg-none");
		}else{
			p1mon.classList.add("mon-dmg-none");
		}
	}
	if (document.getElementById("cc-opp-color").checked){
		var oppImgs = document.getElementsByClassName("right-side");
		if (ev.target.checked){
			for (let monImg of oppImgs){
				monImg.classList.remove("mon-dmg-none")
			}
		}else{
			for (let monImg of oppImgs){
				monImg.classList.add("mon-dmg-none")
			}
		}
		var p2mon = document.getElementById("p2mon");
		if (p2mon){
			if (ev.target.checked){
				p2mon.classList.remove("mon-dmg-none");
			}else{
				p2mon.classList.add("mon-dmg-none");
			}
		}
	}
}

function OppColorSetsChange(ev){
	if (ev.target.checked){
		colorCodeUpdateOpposingTop();
		colorCodeUpdateOpposing();
	}else{
		var oppMons = document.getElementsByClassName("trainer-pok right-side");
		for (let mon of oppMons){
			mon.className = "trainer-pok right-side";
		}
		var p2mon = document.getElementById("p2mon");
		if (p2mon) p2mon.className = "";
	}
}
function setupSideCollapsers(){
	var applyF = (btns) => {
		for (var i = 0; i < btns.length; i++) {
			let btn = btns[i];
			btn.cum = btn.offsetHeight;
			btn.sisterEl = document.getElementsByClassName(btn.getAttribute("data-set"))[0];
			btn.prevEl = btns[i-1] || null;
			if (btn.prevEl){
				btn.cum += btn.prevEl.cum
			}else{
				btn.cum = 0;
			}
			btn.nextEl = btns[i+1] || null;
			btn.onclick = sideCollapsersCorrection
		}
	}
	var leftBtns = document.getElementsByClassName("l-side-button");
	var rigtBtns = document.getElementsByClassName("r-side-button");
	applyF(leftBtns);
	applyF(rigtBtns);
	/*
		readjust the left buttons
		Because i couldn't find a proper way to do it with css
	*/
	for(let btn of leftBtns){
		btn.style.left = "-" + btn.offsetWidth + "px";
	}
	leftBtns[0].onclick();
	rigtBtns[0].onclick();
}
function sideCollapsersCorrection(ev){
	if (ev){
		var arrow = ev.target.children[0] || ev.target.parentNode.children[0];
		collapseArrow(arrow);
	}
	var node = this;
	if (node.tagName != "BUTTON"){
		node = this.target.parentNode;
	}
	var prev = node.prevEl;
	var offset = node.sisterEl.offsetTop;
	var relativeHeight = node.parentNode.offsetTop;
	if(prev){
		//since the position is absolute, this will prevent from eating fellows.
		var prevLowPos = prev.offsetTop + prev.offsetHeight; - relativeHeight ;
		if(offset==0){// collapsed
			offset = prevLowPos;
		}else{// standing
			offset = offset - relativeHeight;
			if (offset < prevLowPos){
				offset = prevLowPos;
			}
		}
	}else{
		if(offset==0){// collapsed
			offset = node.offsetTop;
		}else{// standing
			offset = offset - relativeHeight;
		}
	}
	node.style.top = offset + "px"
	//propagate to next buttons
	if(node.nextEl){
		node.nextEl.onclick()
	}
}
function collapseArrow(arrow){
	var arrBtn = arrow.parentNode;
	var target = arrBtn.getAttribute("data-set");
	for (let div of document.getElementsByClassName(target)){
		div.toggleAttribute("hidden");
	}
	if (arrBtn.classList.contains("l-side-button")){
		if (arrow.classList.contains("arrowdown")){
			arrow.classList.remove("arrowdown");
			arrow.classList.add("arrowright");
		}else{
			arrow.classList.remove("arrowright");
			arrow.classList.add("arrowdown");
		}
	}
	else if (arrBtn.classList.contains("r-side-button")){
		if (arrow.classList.contains("arrowdown")){
			arrow.classList.remove("arrowdown");
			arrow.classList.add("arrowleft");
		}else{
			arrow.classList.remove("arrowleft");
			arrow.classList.add("arrowdown");
		}
	}
}

function applyAutoDetectDoubles() {
	var metadata = (typeof TRAINER_METADATA !== 'undefined') ? TRAINER_METADATA[window.CURRENT_TRAINER] : null;
	var shouldBeDoubles = !!(metadata && metadata.isDouble);
	if (shouldBeDoubles) {
		$("#doubles-format").prop("checked", true).trigger("change");
	} else {
		$("#singles-format").prop("checked", true).trigger("change");
	}
	updateSingleDoublesIcon();
}

function updateSingleDoublesIcon() {
	const isDoubles = $("#doubles-format").is(':checked');
	if (isDoubles) {
		document.getElementById("monDouble").removeAttribute('hidden');
	} else {
		document.getElementById("monDouble").setAttribute('hidden', '');
	}
	updateTeamSlotsVisibility();
}

function buildOppTrainerSlotHtml(next_poks, opposingVal, metadata) {
	var teamSlots = metadata && metadata.teamSlots ? metadata.teamSlots : null;
	var slotsVisible = $("input:radio[name='format']:checked").val() === 'Doubles' && $('#enable-team-slots').is(':checked');
	var useSlots = $('#auto-pseudo-true-doubles').is(':checked') && teamSlots && slotsVisible;
	var slot1 = "", slot2 = "";

	for (var i in next_poks) {
		if (next_poks[i][0].includes(opposingVal)) continue;

		var raw_name = next_poks[i].split("]")[1].split(" (")[0];
		var pok_name = raw_name;
		if (pok_name.includes("Vivillon")) pok_name = "Vivillon";

		var imgHtml = "";
		// this ruined my day
		if (pok_name.includes("-Mega")) {
			var base_name = pok_name.split("-Mega")[0];
			var mega_data_id = CURRENT_TRAINER_POKS[i].split("]")[1];
			imgHtml += `<img class="trainer-pok right-side" src="https://raw.githubusercontent.com/May8th1995/sprites/master/${encodeURIComponent(base_name)}.png" data-id="${mega_data_id}" data-base-name="${base_name}" title="${next_poks[i]}, ${next_poks[i]} BP">`;
		} else if (pok_name.includes("-Ash")) {
			var ash_base_name = pok_name.split("-Ash")[0];
			var ash_data_id = CURRENT_TRAINER_POKS[i].split("]")[1];
			imgHtml += `<img class="trainer-pok right-side" src="https://raw.githubusercontent.com/May8th1995/sprites/master/${encodeURIComponent(ash_base_name)}.png" data-id="${ash_data_id}" data-base-name="${ash_base_name}" title="${next_poks[i]}, ${next_poks[i]} BP">`;
		}
		imgHtml += `<img class="trainer-pok right-side" src="https://raw.githubusercontent.com/May8th1995/sprites/master/${encodeURIComponent(pok_name)}.png" data-id="${CURRENT_TRAINER_POKS[i].split("]")[1]}" title="${next_poks[i]}, ${next_poks[i]} BP">`;

		if (useSlots && teamSlots[raw_name] === 2) {
			slot2 += imgHtml;
		} else {
			slot1 += imgHtml;
		}
	}
	return { slot1: slot1, slot2: slot2 };
}

function repopulateOppTrainerPoks() {
	if (!CURRENT_TRAINER_POKS || !CURRENT_TRAINER_POKS.length) return;
	var html = buildOppRosterHtml();
	$('.trainer-pok-list-opposing').html(html.slot1);
	$('#opp-slot-2').html(html.slot2);
	refreshSideSprites("p2");
	colorCodeUpdateOpposing();
	updateOppPoksDraggability();
}

function setOppPoksDraggable(draggable) {
	var oppMons = document.getElementsByClassName("trainer-pok right-side");
	for (let mon of oppMons) {
		mon.draggable = draggable;
		if (draggable) {
			mon.addEventListener("dragstart", dragstart_handler);
		} else {
			mon.removeEventListener("dragstart", dragstart_handler);
		}
	}
}

function setCopiedPoksDraggable(draggable) {
	var copied = document.querySelectorAll('img.trainer-pok.right-side[data-copied]');
	for (let mon of copied) {
		mon.draggable = draggable;
		if (draggable) {
			mon.addEventListener("dragstart", dragstart_handler);
		} else {
			mon.removeEventListener("dragstart", dragstart_handler);
		}
	}
}

function lockFirstPokInContainer(container) {
	if (!container) return;
	var imgs = container.querySelectorAll('img.trainer-pok.right-side');
	if (!imgs.length) return;
	imgs[0].draggable = false;
	imgs[0].removeEventListener('dragstart', dragstart_handler);
	// If first img is a base form (data-base-name set), its paired mega is next — lock it too
	if (imgs[0].getAttribute('data-base-name') && imgs.length > 1) {
		imgs[1].draggable = false;
		imgs[1].removeEventListener('dragstart', dragstart_handler);
	}
}

function updateOppPoksDraggability() {
	var isDoubles = $("input:radio[name='format']:checked").val() === 'Doubles';
	var autoPseudoTrue = $('#auto-pseudo-true-doubles').is(':checked');
	var teamSlotsEnabled = $('#enable-team-slots').is(':checked');

	setOppPoksDraggable(false);

	if (!isDoubles) return;

	// Copied mons are user-injected, not part of the trainer roster. Keep them draggable when
	// team slots are on so the user can rearrange their slot — even in pseudo doubles, where
	// roster mons stay locked.
	if (teamSlotsEnabled) setCopiedPoksDraggable(true);

	if (autoPseudoTrue) {
		var metadata = typeof TRAINER_METADATA !== 'undefined' ? TRAINER_METADATA[window.CURRENT_TRAINER] : null;
		if (!metadata || metadata.battleType !== 'true') return; // pseudo or unknown: nothing draggable
		// True double: all draggable except first in each slot
		setOppPoksDraggable(true);
		lockFirstPokInContainer(document.querySelector('.trainer-pok-list-opposing'));
		lockFirstPokInContainer(document.getElementById('opp-slot-2'));
	} else if (teamSlotsEnabled) {
		// Slots on, auto mode off: all draggable except first in slot 1
		setOppPoksDraggable(true);
		lockFirstPokInContainer(document.querySelector('.trainer-pok-list-opposing'));
	}
}

function updateTeamSlotsVisibility() {
	var isDoubles = $("input:radio[name='format']:checked").val() === 'Doubles';
	var slotsEnabled = $('#enable-team-slots').is(':checked');
	var showSlots = isDoubles && slotsEnabled;

	$('#player-slot-1-label, #player-slot-hr, #player-slot-2-label').toggle(showSlots);
	$('#team-slot-2').toggle(showSlots);
	$('#opp-slot-1-label, #opp-slot-hr, #opp-slot-2-label').toggle(showSlots);
	$('#opp-slot-2').toggle(showSlots);

	if (!showSlots) {
		$('#team-slot-2 .trainer-pok').each(function () {
			$('#team-poke-list').append(spriteHost(this));
		});
	}

	repopulateOppTrainerPoks();
	updateOppPoksDraggability();
	updateDoublesTypeLabel();
}

function updateDoublesTypeLabel() {
	var isEnabled = $('#auto-pseudo-true-doubles').is(':checked');
	var isDoubles = $("input:radio[name='format']:checked").val() === 'Doubles';
	if (isEnabled && isDoubles) {
		var metadata = typeof TRAINER_METADATA !== 'undefined' ? TRAINER_METADATA[window.CURRENT_TRAINER] : null;
		var label = '';
		if (metadata && metadata.isDouble && metadata.battleType === 'true') label = '(True Double)';
		else if (metadata && metadata.isDouble && metadata.battleType === 'pseudo') label = '(Pseudo Double)';
		if (label) {
			$('#doubles-type-label').text(label).show();
		} else {
			$('#doubles-type-label').hide().text('');
		}
	} else {
		$('#doubles-type-label').hide().text('');
	}
}

function runAutoDetectDoubles() {
	var metadata = typeof TRAINER_METADATA !== 'undefined' ? TRAINER_METADATA[window.CURRENT_TRAINER] : null;
	var shouldBeDoubles = !!(metadata && metadata.isDouble);
	if (shouldBeDoubles) {
		$("#doubles-format").prop("checked", true).trigger("change");
	} else {
		$("#singles-format").prop("checked", true).trigger("change");
	}
	updateSingleDoublesIcon();
}

function updateAutoPseudoTrueDoubles() {
	var isEnabled = $('#auto-pseudo-true-doubles').is(':checked');
	if (isEnabled) {
		$('#auto-detect-doubles').prop('checked', true).prop('disabled', true);
		$('#enable-team-slots').prop('checked', true).prop('disabled', true);
		runAutoDetectDoubles();
	} else {
		$('#auto-detect-doubles').prop('disabled', false);
		$('#enable-team-slots').prop('disabled', false);
		updateTeamSlotsVisibility();
	}
}

function hideAiOptions() {
	$("#aiOptions").hide();
	$("#aiOptions div:has(input)").each(function () {
		$(this).hide();
	});
}

function hideDisclaimers() {
	$("#disclaims").hide();
	$("#disclaims li").each(function () {
		$(this).hide();
	});
}

function showAiOptionsDiv() {
	if ($("#disableAiMovePercentage").is(":checked")) {
		return;
	}
	
	$("#aiOptions").show();
	$("#aiOptions .row").show();
}

function showDisclaimers() {
	if ($("#disableAiMovePercentage").is(":checked")) {
		return;
	}

	$("#disclaims").show();
}

function hideAiOptionsAndDisclaimers() {
	hideAiOptions();
	hideDisclaimers();
}

function showAiOptionsAndDisclaimers() {
	if ($("#disableAiMovePercentage").is(":checked")) {
		return;
	}

	showAiOptionsDiv();
	showDisclaimers();
}

function renderChangelogGrouped(items, listSelector) {
	var groups = [];
	var versionMap = {};
	for (var entry of items) {
		var key = entry.majorVersion + '.' + entry.minorVersion + '.' + entry.patchVersion;
		if (!versionMap[key]) {
			versionMap[key] = [];
			groups.push({ key: key, entries: versionMap[key] });
		}
		versionMap[key].push(entry.desc);
	}
	for (var group of groups) {
		var inner = group.entries.length === 1
			? ' - ' + group.entries[0]
			: '<ul>' + group.entries.map(function(d) { return '<li>' + d + '</li>'; }).join('') + '</ul>';
		$(listSelector).prepend('<li><strong>v' + group.key + '</strong>' + inner + '</li>');
	}
}

function showChangelog() {
	$('#changelog-overlay').fadeIn(200);
}

function showCredits() {
	$('#credits-overlay').fadeIn(150);
}

function showMassExport() {
	$('#massExport-overlay').fadeIn(200);
}

function showMassExportR() {
	$('#massExportR-overlay').fadeIn(200);
}

$(document).ready(function () {
	window.pageInitializing = true;
	var params = new URLSearchParams(window.location.search);
	var g = GENERATION[params.get('gen')] || 8;
	$("#gen" + g).prop("checked", true);
	$("#gen" + g).change();
	$("#percentage").prop("checked", true);
	$("#percentage").change();
	$("#singles-format").prop("checked", true);
	$("#singles-format").change();
	loadDefaultLists();
	$(".move-selector").select2({
		dropdownAutoWidth: true,
		matcher: function (term, text) {
			// 2nd condition is for Hidden Power
			return text.toUpperCase().indexOf(term.toUpperCase()) === 0 || text.toUpperCase().indexOf(" " + term.toUpperCase()) >= 0;
		}
	});
	let last = localStorage.getItem("lasttimetrainer");
	$(".set-selector").val(getFirstValidSetOption().id);
	$(".set-selector").change();
	refreshCritRateLabels();
	$(".terrain-trigger").bind("change keyup", getTerrainEffects);
	$("#previous-trainer").click(previousTrainer);
	$("#next-trainer").click(nextTrainer);
	$(document).on("keydown", function (ev) {
		// Option/Alt + ← / → navigate the trainers. Leave editable fields
		// alone so Option+Arrow keeps its word-navigation behavior there.
		if (!ev.altKey || ev.ctrlKey || ev.metaKey) return;
		if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
		var target = ev.target;
		if (target && (target.isContentEditable ||
			/^(INPUT|TEXTAREA|SELECT)$/.test(target.nodeName))) return;
		ev.preventDefault();
		if (ev.key === "ArrowLeft") previousTrainer();
		else nextTrainer();
	});
	$("#reset-trainer").click(resetTrainer);
	$('#show-cc').click(showColorCodes);
	$('#hide-cc').click(hideColorCodes);
	$('#refr-cc').click(refreshColorCode);
	$('#info-cc').click(toggleInfoColorCode);
	$('#trash-pok').click(TrashPokemon);
	$('#cc-spe-border').change(SpeedBorderSetsChange);
	$('#cc-ohko-color').change(ColorCodeSetsChange);
	$('#cc-opp-color').change(OppColorSetsChange);
	$('#cc-spe-border')[0].checked=true;
	$('#cc-ohko-color')[0].checked=true;
	$('#cc-opp-color')[0].checked=false;
	$(document).on("change", "#colorCodeMonHeader", colorCodeUpdatePlayerTop);
	$('#singles-format').click(updateSingleDoublesIcon);
	$('#doubles-format').click(updateSingleDoublesIcon);
	$('#auto-detect-doubles').prop('checked', localStorage.getItem('autoDetectDoubles') === 'true');
	$('#auto-detect-doubles').change(function () {
		localStorage.setItem('autoDetectDoubles', this.checked);
		if (this.checked) {
			applyAutoDetectDoubles();
		}
	});
	$('#enable-team-slots').prop('checked', localStorage.getItem('enableTeamSlots') === 'true');
	$('#enable-team-slots').change(function () {
		localStorage.setItem('enableTeamSlots', this.checked);
		updateTeamSlotsVisibility();
	});
	$('#auto-pseudo-true-doubles').prop('checked', localStorage.getItem('autoPseudoTrueDoubles') === 'true');
	$('#auto-pseudo-true-doubles').change(function () {
		localStorage.setItem('autoPseudoTrueDoubles', this.checked);
		updateAutoPseudoTrueDoubles();
	});
	$('#reset-field-on-trainer-change').prop('checked', localStorage.getItem('resetFieldOnTrainerChange') === 'true');
	$('#reset-field-on-trainer-change').change(function () {
		localStorage.setItem('resetFieldOnTrainerChange', this.checked);
	});
	updateAutoPseudoTrueDoubles();
	for (let dropzone of document.getElementsByClassName("dropzone")) {
		dropzone.ondragenter=handleDragEnter;
		dropzone.ondragleave=handleDragLeave;
		dropzone.ondrop=drop;
		dropzone.ondragover=allowDrop;
	}
	for (let zone of document.getElementsByClassName("opp-slot-dropzone")) {
		zone.ondragenter=handleDragEnter;
		zone.ondragleave=handleDragLeave;
		zone.ondrop=drop;
		zone.ondragover=allowDrop;
	}

	// right-click a mon to toggle between team and box
	$(document).on('contextmenu', '.trainer-pok.left-side', function (e) {
		e.preventDefault();
		var target = this;
		var host = spriteHost(target);
		if (BOX_CONTAINERS.includes(host.parentNode.id)) {
			document.getElementById('team-poke-list').appendChild(host);
			if (seedPlayerTeamLockStateForSet(target.dataset.id)) refreshSideSprites("p1");
		} else {
			untrackPlayerTeamState(target.dataset.id);
			// back to the box it belongs to, at the slot it has been holding
			writeBoxOrder(boxMembers, function (img, container) {
				return alreadyInBox(img, container) || img === target;
			});
		}
	});

	//select last trainer
	if (last !== null && !isNaN(parseInt(last, 10))) {
		selectTrainer(parseInt(last, 10));
	};
	window.pageInitializing = false;

	// set crit checkboxes to align their values
	/* Crits on the top of the screen */
	$(".top-crit").change(function() {
		const idSuffix = this.id.substr(this.id.length - 2);
		if ($(`#crit${idSuffix}`).is(":checked") != this.checked) {
			$(`#crit${idSuffix}`).click();
		}

		// click result
		$(`#resultMove${idSuffix}`).click();
	});

	$(".move-crit").change(function() {
		const idSuffix = this.id.substr(this.id.length - 2);
		if ($(`#critTop${idSuffix}`).is(":checked") != this.checked) {
			$(`#critTop${idSuffix}`).click();
		}
	});

	// hide ai options
	hideAiOptionsAndDisclaimers();

	// set changelog text
	renderChangelogGrouped(CHANGELOG, "#changelog-content-list");
	var changeLogLine = CHANGELOG[CHANGELOG.length - 1];
	const latestChangelogVersion = `${changeLogLine.majorVersion}.${changeLogLine.minorVersion}.${changeLogLine.patchVersion}`;

	// set bjir changelog text
	renderChangelogGrouped(BJIR_CHANGELOG, "#bjir-changelog-content-list");
	var bjirChangeLogLine = BJIR_CHANGELOG[BJIR_CHANGELOG.length - 1];
	const latestBjirVersion = `${bjirChangeLogLine.majorVersion}.${bjirChangeLogLine.minorVersion}.${bjirChangeLogLine.patchVersion}`;

	const mainIsNew = localStorage.getItem("lastChangelogVersion") !== latestChangelogVersion;
	const bjirIsNew = localStorage.getItem("lastBjirChangelogVersion") !== latestBjirVersion;

	if (mainIsNew) {
		$('#changelog-main-badge').addClass('visible');
	}
	if (bjirIsNew) {
		$('#changelog-bjir-badge').addClass('visible');
	}

	// show changelog if either tab has new entries
	if (mainIsNew || bjirIsNew) {
		showChangelog();
	}

	// tab switching
	$('.changelog-tab').on('click', function () {
		$('.changelog-tab').removeClass('active');
		$(this).addClass('active');
		var tab = $(this).data('tab');
		if (tab === 'main') {
			$('#changelog-content').removeAttr('hidden');
			$('#bjir-changelog-content').attr('hidden', '');
		} else {
			$('#bjir-changelog-content').removeAttr('hidden');
			$('#changelog-content').attr('hidden', '');
		}
	});

	$('#show-changelog').on('click', function () {
      	showChangelog();
    });

	$('#show-credits').on('click', function () {
      	showCredits();
    });

    $('#changelog-close, #changelog-overlay').on('click', function (e) {
      if (e.target.id === 'changelog-close' || e.target.id === 'changelog-overlay') {
        $('#changelog-overlay').fadeOut(200);
		localStorage.setItem("lastChangelogVersion", latestChangelogVersion);
		localStorage.setItem("lastBjirChangelogVersion", latestBjirVersion);
		$('#changelog-main-badge').removeClass('visible');
		$('#changelog-bjir-badge').removeClass('visible');
      }
    });

    $('#massExport-close, #massExport-overlay').on('click', function (e) {
      if (e.target.id === 'massExport-close' || e.target.id === 'massExport-overlay') {
        $('#massExport-overlay').fadeOut(200);
      }
    });

	$('#credits-close, #credits-overlay').on('click', function (e) {
      if (e.target.id === 'credits-close' || e.target.id === 'credits-overlay') {
        $('#credits-overlay').fadeOut(200);
      }
    });

	$("#showGauntlets").change(function() {
		CURRENT_GAUNTLET_TRAINERS = getGauntletTrainers($(".set-selector.opposing").val());
		repopulateOppTrainerPoks();
	});
    $('#massExportR-close, #massExportR-overlay').on('click', function (e) {
      if (e.target.id === 'massExportR-close' || e.target.id === 'massExportR-overlay') {
        $('#massExportR-overlay').fadeOut(200);
      }
    });
});

/* Click-to-copy function */
$("#mainResult").click(function () {
	navigator.clipboard.writeText($("#mainResult").text()).then(function () {
		document.getElementById('tooltipText').style.visibility = 'visible';
		setTimeout(function () {
			document.getElementById('tooltipText').style.visibility = 'hidden';
		}, 2000);
	});
});

$("#sort-by-speed-btn").click(function () {
	function getSpe(img) {
		try { return createPokemon(img.dataset.id).stats.spe; } catch(e) { return -1; }
	}
	sortBoxes(function (a, b) {
		var aSpd = getSpe(a);
		var bSpd = getSpe(b);
		if (bSpd !== aSpd) return bSpd - aSpd;
		return a.dataset.id.localeCompare(b.dataset.id);
	});
});

$("#sort-by-name-btn").click(function () {
	sortBoxes(function (a, b) {
		return a.dataset.id.localeCompare(b.dataset.id);
	});
});

$("#return-team-btn").click(function () {
	returnTeamToBox();
});

$("#lock-team-state-btn").click(function () {
	var locked = !$(this).hasClass("locked");
	$(this).toggleClass("locked", locked).attr("aria-pressed", locked ? "true" : "false");
	$(this).text(locked ? "\uD83D\uDD12" : "\uD83D\uDD13");
	clearPlayerTeamLockStates();
	if (locked) {
		seedPlayerTeamLockStates();
		savePlayerTeamState(CURRENT_PLAYER_SET);
	}
});
