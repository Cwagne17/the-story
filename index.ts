import "@expo/metro-runtime";
import { registerRootComponent } from "expo";
import "./app/globals.css";
import StoryAtlas from "./app/components/atlas/StoryAtlas";

registerRootComponent(StoryAtlas);
