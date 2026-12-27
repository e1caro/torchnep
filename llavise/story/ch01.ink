// Chapter 1 — La calor. Above, Barrio de Santa Cruz, 3:40 on the hottest night of the year.
VAR helped_encarna = false

=== call ===
# sfx:phone
Espe: Bravo Locksmiths, twenty-four hours. It's twenty to four, so this had better be a door.
Voice: Door won't open. Callejón del Agua, by the wall. Cash.
Espe: Which number?
Voice: You'll know it.
Espe: "You'll know it." Ojú. Thirty-one degrees at four in the morning and I get a poet.
-> END

=== moto ===
Espe: Stay. If they tow you again I'm walking to the depot in this heat, and then I'm setting fire to it.
-> END

=== neighbour ===
Encarna: Espe! Espe, mi arma, thank God. The door's shut itself with the keys inside, and the cat's looking at me through the window like I'm a stranger.
Espe: Encarna. It's four in the morning.
Encarna: And I'm in my dressing gown in the street. I know what time it is.
* [Open it for her]
    Espe: Two pins and a prayer. Hold my torch.
* [You're on a job]
    Espe: I've a call-out waiting. ...Fine. Thirty seconds. Hold my torch.
- ~ helped_encarna = true
-> END

=== neighbour_done ===
Encarna: You're a saint. I'll leave you a tortilla on the windowsill.
Espe: You said that in March.
Encarna: And did I not?
Espe: ...You did.
Encarna: Then. Where are you off to at this hour?
Espe: Callejón del Agua. By the wall.
Encarna: There's no doors on that side, hija. It's all wall.
-> END

=== remedios ===
Remedios: Got a cigarette?
Espe: I've got a euro and a headache.
Remedios: I'll take the euro. Keep the headache, you'll want it later. # sfx:coin
Remedios: You're going to the wall.
Espe: I'm going to a door.
Remedios: That's what I said. Don't open that one, hija.
Espe: Opening is what I do, señora. People pay me.
Remedios: Somebody's paying. I didn't say it was you they were paying for.
Remedios: Ea. Ya avisé. I've warned you. That's all I'm allowed.
-> END

=== tieso_asleep ===
Espe: Sorry. Didn't mean to wake you.
Tieso: You did not. I do not sleep. I keep still, which is cheaper.
Tieso: Not tonight, señorita. Tomorrow you will need me. Bring something you won't get back.
Espe: ...Right. Good night.
-> END

=== wall ===
Espe: Callejón del Agua. Wall. More wall. "You'll know it."
Espe: ...That's a keyhole. There's a keyhole in the Alcázar wall with no door round it.
Madeja: Don't. Please. If you can see it, don't.
Espe: Hey. Hey, you're bleeding. That's a lot of... Sit still. I'm calling an ambulance.
Madeja: It won't come. They won't see me. They won't see you either, if you stay.
# sfx:flute
Espe: What's that? Who whistles for knives to sharpen at four in the morning?
Madeja: The ones who did this. They're early. They are always early.
Madeja: The door. It only shuts for me. It won't open for me. Nobody opens. Go. Please go.
* [Pick the lock]
    Espe: Nobody opens. Right. Hold on to my jacket and don't die on it, it's rented.
* [Ask questions later]
    Espe: Later, you're telling me all of this. Twice. Slowly.
- -> END

=== inside ===
Espe: This isn't here. I've done every lock from here to the Murillo gardens. There's no courtyard behind that wall. There's a car park.
Madeja: Not for you. Not any more. Out of the light, quickly. They look by light.
-> END

=== pass ===
Amolao: A locksmith, on the wrong side of a wall. Do you smell that, Chiflo? Three-in-one oil and good intentions. # auto:5
Amolao: He says: fresh blood on the step. I say: patience. A blade is only as good as its last stroke. # auto:5.5 # sfx:flute
Amolao: Little Llavisé! We only want the ring. The fingers may stay on it or not, as you like. # auto:5.5
Amolao: He says they are not here. He is seldom wrong, and never interesting. Come. The wall will keep them for us. # auto:5.5 # sfx:flute
-> END

=== after ===
Espe: They've gone.
Madeja: They never go. They go round.
Madeja: I have to shut it. Help me up.
-> END

=== shut ===
Madeja: ¡Ya avisé! # sfx:lock_shut # door:postigo:close
Espe: ...It's a wall. It was a door, and now it's a wall. You did that with a key.
Madeja: I shut. It is all we do. My mother shut, and hers. We keep the thirteen gates that Seville pulled down, and when the river comes we shut them and cry the warning. Llave. Aviso. La Llavisé.
Espe: The gates were demolished in eighteen-sixty-something. I did a course.
Madeja: Above. Things that are pulled down have to go somewhere.
Madeja: I am Madeja. I am the last one. And you opened a gate, which nobody can do.
Espe: I'm Espe. I open things for forty euros plus the call-out. It isn't a miracle, it's a trade.
Madeja: Then it is a very dangerous trade, Espe. Somebody rang for you tonight. It was not me.
-> END

=== gate ===
Madeja: That is the Puerta de la Carne. It stood at the end of your street until your great-great-grandmother's time. Now it stands here.
Madeja: Its key is the only one they did not take. One, of thirteen.
* [What's behind it?]
    Madeja: Below. Everything Seville forgot.
* [Who were those two?]
    Madeja: Knife-grinders. Sworn to the Holy Office, for the occasion. Do not ask me which office. Above, you closed it. Below, nobody told it.
- Madeja: I have to go down before it is light. You must go home and forget me. People do. It is easy for them.
Espe: You're not going anywhere with a hole in your side. Sit. I've a first-aid kit that's only two years out of date.
Madeja: ...Why did you open it?
Espe: You said please.
-> END

=== sleep ===
Madeja: I am sorry, Espe. I think I have cost you something. # auto:4.5
-> END
