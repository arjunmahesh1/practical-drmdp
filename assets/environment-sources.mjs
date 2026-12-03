import {environments} from './environments.mjs';

const gym = 'https://gymnasium.farama.org/';
const isaacTasks = 'https://github.com/isaac-sim/IsaacLab/blob/v2.3.0/source/isaaclab_tasks/isaaclab_tasks/';
const taskUrls = new Map(Object.entries({
  walker: environments.Walker2d.url,
  halfcheetah: environments.HalfCheetah.url,
  pusher: environments.Pusher.url,
  lunar: environments.LunarLander.url,
  pickcube: environments.PickCube.url,
  reacher: gym+'environments/mujoco/reacher/',
  hopper: gym+'environments/mujoco/hopper/',
  'ant-mujoco': gym+'environments/mujoco/ant/',
  ant: isaacTasks+'direct/ant/__init__.py',
  humanoid: isaacTasks+'direct/humanoid/__init__.py',
  anymal: isaacTasks+'manager_based/locomotion/velocity/config/anymal_d/__init__.py',
  drawer: isaacTasks+'manager_based/manipulation/cabinet/config/franka/__init__.py',
  lift: isaacTasks+'manager_based/manipulation/lift/config/franka/__init__.py',
}));

const projects = new Map(Object.entries({
  'Isaac Lab': {url:'https://developer.nvidia.com/isaac/lab', icon:'nvidia.svg'},
  Gymnasium: {url:gym, icon:'gymnasium.png'},
  'ManiSkill 3': {url:'https://www.maniskill.ai/', icon:'maniskill.svg'},
  MuJoCo: {url:'https://mujoco.org/', icon:'mujoco.ico'},
  Box2D: {url:'https://box2d.org/', icon:'box2d.png'},
  'Isaac Sim / PhysX': {url:'https://docs.isaacsim.omniverse.nvidia.com/latest/index.html'},
  'SAPIEN / PhysX': {url:'https://sapien-sim.github.io/docs/user_guide/index.html'},
}));

export function environmentSources({id,framework,simulator}){
  return {
    task:taskUrls.get(id),
    projects:[framework,simulator].flatMap(name=>projects.has(name)?[{name,...projects.get(name)}]:[]),
  };
}
