# Greggy

Workout tracker that builds your plan from a few setup questions, then coaches progressive overload. Live at https://abhi68402.github.io/greggy/

> Note: parts of the feature list below are from older versions (the watch and protein tracker were removed).

- **Form demos:** Andrew Kwong (DeltaBolic) form clips that loop like a GIF, played from YouTube
- **Day preview:** tap any day to see its exercises, goals and form demos before starting
- **Huawei watch:** live heart rate during workouts over Bluetooth (turn on heart rate data broadcasts; Chrome on Android or desktop)
- **Progressive overload:** a goal for each exercise every session (add a rep, then add 2.5 kg), plus warm-up sets and a plate calculator
- **Insights after every workout:** today vs last time, new bests, this week's sets per muscle, abs days and volume
- **Progress:** chart of estimated 1-rep max per exercise, records and recent sessions
- Rest timer with sound and vibration, screen stays awake during a workout, swap an exercise when a machine is busy
- Bottom tab bar (Today, Workout, Progress, Me) with a mini bar to jump back into a running workout
- Routine editor: reorder, add or remove exercises, change sets and rest, reset to the original plan
- Protein tracker with quick-add buttons and a 7-day view; muscle map of this week's training
- Body-weight log with trend and maintenance calories, 16-week training calendar, settings
- Installable and works offline (PWA). Data stays in your browser; History → Copy backup or Download file to keep a copy.

Built with plain JavaScript, Chart.js, the YouTube IFrame API and a service worker. Exercise photos are from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain). Videos belong to their creators and play from YouTube.

## Credits

- Muscle map body outline: [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) by Hicham ELABBASSI, MIT License.


## UI credits

The v20 design layer ports component patterns to plain CSS/JS from [Magic UI](https://magicui.design) (MIT): Border Beam, Shine Border, Shimmer Button, Animated Circular Progress Bar, Number Ticker, Magic Card, Blur Fade, Animated List, Bento Grid, Ripple Button and Animated Shiny Text. The sliding tab indicator follows the [UI Layout](https://www.ui-layout.com) tabs pattern; shiny text also appears in [Eldora UI](https://www.eldoraui.site).
