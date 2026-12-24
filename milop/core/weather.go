package core

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// The forecast comes from Open-Meteo, which needs no account; only the coordinates of the city go out.

type place struct {
	Name string  `json:"name"`
	Lat  float64 `json:"lat"`
	Lon  float64 `json:"lon"`
}

func (n *Node) getJSON(ctx context.Context, link string, out any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, link, nil)
	if err != nil {
		return err
	}
	req.Header.Set("User-Agent", agent)
	res, err := n.http.Do(req)
	if err != nil {
		return errors.New("no hay conexión a internet")
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("el servicio responde %d", res.StatusCode)
	}
	return json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(out)
}

func (n *Node) FindPlaces(ctx context.Context, name string) ([]Doc, error) {
	var r struct {
		Results []struct {
			Name, Admin1, Country, Timezone string
			Latitude, Longitude             float64
		}
	}
	if err := n.getJSON(ctx, n.urls.geocode+"/v1/search?count=6&language=es&name="+url.QueryEscape(name), &r); err != nil {
		return nil, err
	}
	out := []Doc{}
	for _, x := range r.Results {
		out = append(out, Doc{"name": x.Name, "region": strings.Trim(x.Admin1+", "+x.Country, ", "), "lat": x.Latitude, "lon": x.Longitude, "zone": x.Timezone})
	}
	return out, nil
}

func (n *Node) home() (place, bool) {
	d := n.Setting("place")
	if d.Str("name") == "" {
		return place{}, false
	}
	return place{d.Str("name"), d.Num("lat"), d.Num("lon")}, true
}

// Forecast answers seven days and the next hours for a place, at most an hour old for the person's own.
func (n *Node) Forecast(ctx context.Context, p place) (Doc, error) {
	key := fmt.Sprintf("%.2f,%.2f", p.Lat, p.Lon)
	have := n.S.Get("_weather", key)
	now := float64(n.now().UnixMilli())
	if have != nil && now-have.Num("at") < 3600*1000 {
		return have, nil
	}
	var r struct {
		Current struct {
			Temp float64 `json:"temperature_2m"`
			Code int     `json:"weather_code"`
			Wind float64 `json:"wind_speed_10m"`
			Day  int     `json:"is_day"`
		} `json:"current"`
		Hourly struct {
			Time []string  `json:"time"`
			Temp []float64 `json:"temperature_2m"`
			Code []int     `json:"weather_code"`
			Rain []float64 `json:"precipitation_probability"`
		} `json:"hourly"`
		Daily struct {
			Time    []string  `json:"time"`
			Code    []int     `json:"weather_code"`
			Max     []float64 `json:"temperature_2m_max"`
			Min     []float64 `json:"temperature_2m_min"`
			Rain    []float64 `json:"precipitation_probability_max"`
			Sunrise []string  `json:"sunrise"`
			Sunset  []string  `json:"sunset"`
		} `json:"daily"`
	}
	link := fmt.Sprintf("%s/v1/forecast?latitude=%.3f&longitude=%.3f&current=temperature_2m,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7", n.urls.weather, p.Lat, p.Lon)
	if err := n.getJSON(ctx, link, &r); err != nil {
		if have != nil && now-have.Num("at") < 24*3600*1000 {
			return have, nil
		}
		return nil, err
	}
	days := []Doc{}
	for i, d := range r.Daily.Time {
		if i >= len(r.Daily.Code) || i >= len(r.Daily.Max) || i >= len(r.Daily.Min) || i >= len(r.Daily.Rain) || i >= len(r.Daily.Sunrise) || i >= len(r.Daily.Sunset) {
			break
		}
		days = append(days, Doc{"date": d, "code": r.Daily.Code[i], "text": sky(r.Daily.Code[i]), "max": r.Daily.Max[i], "min": r.Daily.Min[i], "rain": r.Daily.Rain[i], "sunrise": tail(r.Daily.Sunrise[i]), "sunset": tail(r.Daily.Sunset[i])})
	}
	hours := []Doc{}
	for i, t := range r.Hourly.Time {
		if i >= len(r.Hourly.Temp) || i >= len(r.Hourly.Code) || i >= len(r.Hourly.Rain) || i >= 48 {
			break
		}
		hours = append(hours, Doc{"t": t, "temp": r.Hourly.Temp[i], "code": r.Hourly.Code[i], "rain": r.Hourly.Rain[i]})
	}
	if _, err := n.S.Put("_weather", key, Doc{"at": now, "place": p.Name, "temp": r.Current.Temp, "code": r.Current.Code, "text": sky(r.Current.Code), "wind": r.Current.Wind, "days": days, "hours": hours}); err != nil {
		return nil, err
	}
	return n.S.Get("_weather", key), nil
}

func tail(s string) string {
	if i := strings.IndexByte(s, 'T'); i >= 0 {
		return s[i+1:]
	}
	return s
}

func sky(code int) string {
	switch {
	case code == 0:
		return "despejado"
	case code <= 2:
		return "algo nublado"
	case code == 3:
		return "nublado"
	case code <= 48:
		return "niebla"
	case code <= 57:
		return "llovizna"
	case code <= 67:
		return "lluvia"
	case code <= 77:
		return "nieve"
	case code <= 82:
		return "chubascos"
	case code <= 86:
		return "nevadas"
	default:
		return "tormenta"
	}
}

func forecastDay(f Doc, date string) Doc {
	l, _ := f["days"].([]any)
	for _, x := range l {
		if m, ok := x.(map[string]any); ok && Doc(m).Str("date") == date {
			return m
		}
	}
	return nil
}

func dayWeather(d Doc) string {
	s := fmt.Sprintf("%s, entre %.0f y %.0f grados", d.Str("text"), d.Num("min"), d.Num("max"))
	if d.Num("rain") >= 25 {
		s += fmt.Sprintf(", %.0f %% de probabilidad de lluvia", d.Num("rain"))
	}
	return s
}

// weatherLine is one sentence about the weather at home, or "" when it is not known.
func (n *Node) weatherLine(ctx context.Context, ahead int) string {
	p, ok := n.home()
	if !ok {
		return ""
	}
	ctx, stop := context.WithTimeout(ctx, 5*time.Second)
	defer stop()
	f, err := n.Forecast(ctx, p)
	if err != nil {
		return ""
	}
	d := forecastDay(f, n.clock().AddDate(0, 0, ahead).Format(dayFmt))
	if d == nil {
		return ""
	}
	return "En " + p.Name + ", " + dayWeather(d) + "."
}

func (n *Node) weatherRule(ctx context.Context, when, city string) (*reply, error) {
	p, ok := n.home()
	if strings.TrimSpace(city) != "" && !(ok && plain(city) == plain(p.Name)) {
		l, err := n.FindPlaces(ctx, city)
		if err != nil {
			return nil, err
		}
		if len(l) == 0 {
			return say("", "No encuentro %s en el mapa.", capital(city))
		}
		p, ok = place{l[0].Str("name"), l[0]["lat"].(float64), l[0]["lon"].(float64)}, true
	}
	if !ok {
		return say("ajustes", "Dime primero en qué ciudad vives, en Ajustes.")
	}
	f, err := n.Forecast(ctx, p)
	if err != nil {
		return nil, err
	}
	date := n.today()
	if strings.TrimSpace(when) != "" {
		if w, _, ok := parseWhen(when, n.clock()); ok {
			date = w.Date
		}
	}
	d := forecastDay(f, date)
	if d == nil {
		return say("", "Solo tengo la previsión de los próximos siete días.")
	}
	s := capital(sayDay(date, n.clock())) + " en " + p.Name + ": " + dayWeather(d) + "."
	if date == n.today() {
		s += fmt.Sprintf(" Ahora hay %.0f grados.", f.Num("temp"))
	}
	return say("hoy", "%s", s)
}
