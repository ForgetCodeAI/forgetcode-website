"""Authored scenes for the exact `volume` tutorial. No runtime code generation.

The same tile objects move between positions; colors retain their original row.
Every scene has a ten-second visual timeline, warped by the audio master clock.
"""
from manim import *
import numpy as np

BG = '#FBFCFD'
INK = '#263C4A'
MUTED = '#738592'
BLUE = '#4486AA'
GREEN = '#5B977C'
GOLD = '#C79A4A'
COLORS = [BLUE, GREEN, GOLD]


def text(value, size=25, color=INK):
    return Text(str(value), font='Arial', font_size=size, color=color)


def tile(value, size=.65):
    color = COLORS[(value // 4) % 3]
    box = RoundedRectangle(width=size, height=size, corner_radius=.09,
                           stroke_color=color, stroke_width=1.5,
                           fill_color=color, fill_opacity=.12)
    label = text(value, 22, color)
    label.move_to(box)
    return VGroup(box, label)


def vector_position(i):
    # A long vector wraps on screen, explicitly labelled as one dimension.
    return np.array([-4.4 + (i % 12)*.8, 1.05 - (i//12)*1.4, 0.])


def volume_position(i, transposed=False):
    layer, row, col = i//12, (i%12)//4, i%4
    if transposed:
        return np.array([-2.85+layer*5.7+(row-1)*.85, 1.25-col*.85, 0.])
    return np.array([-2.85+layer*5.7+(col-1.5)*.85, .95-row*.85, 0.])


class VolumeScene(Scene):
    def setup(self):
        self.camera.background_color = BG
        self.elapsed = 0.

    def heading(self, title, code):
        self.add(text(title, 29).move_to([0,3.65,0]))
        self.add(text(code, 20, MUTED).move_to([0,3.05,0]))

    def foot(self, label):
        return text(label, 23, MUTED).move_to([0,-3.35,0])

    def hold_to(self, t):
        if t > self.elapsed:
            self.wait(t-self.elapsed)
            self.elapsed = t

    def act_to(self, t, *animations, **kwargs):
        self.play(*animations, run_time=t-self.elapsed, **kwargs)
        self.elapsed = t

    def finish(self):
        self.hold_to(10)

    def tiles(self, position=volume_position, values=range(24)):
        return {i: tile(i).move_to(position(i)) for i in values}

    def planes(self):
        return VGroup(*[VGroup(
            RoundedRectangle(width=4.25,height=3.75,corner_radius=.18,
                             stroke_color='#DDE7EC',stroke_width=1,fill_opacity=0).move_to([-2.85+l*5.7,-.05,0]),
            text('layer '+str(l),19,MUTED).move_to([-2.85+l*5.7,2.15,0])) for l in range(2)])


class ImportTorch(VolumeScene):
    def construct(self):
        self.heading('First, a language for tensors.', 'import torch')
        module=RoundedRectangle(width=3.3,height=1.5,corner_radius=.2,stroke_color=BLUE,fill_color=BLUE,fill_opacity=.08).move_to([-3,0,0])
        scope=RoundedRectangle(width=3.3,height=1.5,corner_radius=.2,stroke_color=GREEN,fill_color=GREEN,fill_opacity=.08).move_to([3,0,0])
        source=text('PyTorch',35,BLUE).move_to(module)
        name=text('torch',35,GREEN).move_to(scope)
        self.add(module,source,self.foot('A module in scope. No tensor values yet.'))
        self.hold_to(2)
        self.act_to(5,Create(Arrow([-1.2,0,0],[1.2,0,0],color=MUTED)),FadeIn(scope),TransformFromCopy(source,name))
        self.add(text('module',19,MUTED).move_to([-3,-1.3,0]),text('Python name',19,MUTED).move_to([3,-1.3,0]))
        self.finish()


class Sequence(VolumeScene):
    def construct(self):
        self.heading('Every value has a position.', 'values = torch.arange(24)')
        tiles=self.tiles(vector_position)
        self.add(self.foot('shape (24,)   ·   one vector, wrapped to fit'))
        self.add(text('0–11',16,MUTED).move_to([-5.45,1.05,0]),text('12–23',16,MUTED).move_to([-5.45,-.35,0]))
        self.hold_to(.5)
        self.act_to(6,LaggedStart(*[FadeIn(obj) for obj in tiles.values()],lag_ratio=.055))
        callout=text('24 is the stopping point, not a value.',22,BLUE).move_to([0,-2,0])
        self.act_to(8,FadeIn(callout))
        self.finish()


class Reshape(VolumeScene):
    def construct(self):
        self.heading('Same values. New coordinates.', 'volume = values.reshape(2, 3, 4)')
        tiles=self.tiles(vector_position)
        footer=self.foot('24 = 2 layers × 3 rows × 4 columns')
        self.add(*tiles.values(),footer)
        order=text('One vector · wrapped across two lines',19,MUTED).move_to([0,2.05,0])
        self.add(order)
        self.hold_to(1.5)
        self.act_to(3.6,Indicate(VGroup(*[tiles[i] for i in range(12)]),color=BLUE,scale_factor=1.04),Indicate(VGroup(*[tiles[i] for i in range(12,24)]),color=GREEN,scale_factor=1.04))
        self.hold_to(5.5)
        self.act_to(8.3,FadeOut(order),FadeIn(self.planes()),*[obj.animate.move_to(volume_position(i)) for i,obj in tiles.items()],rate_func=smooth)
        ring=SurroundingRectangle(tiles[12],color=GREEN,buff=.07,corner_radius=.1)
        self.act_to(9.4,Create(ring),FadeTransform(footer,self.foot('values[12] → volume[1, 0, 0] → 12')))
        self.finish()


class SelectLayer(VolumeScene):
    def construct(self):
        self.heading('Choose a layer.', 'volume[1, 1]    →    first index: 1')
        tiles=self.tiles();planes=self.planes();footer=self.foot('(2, 3, 4) → (3, 4)')
        self.add(planes,*tiles.values(),footer)
        self.hold_to(3.3)
        self.act_to(5.2,*[tiles[i].animate.set_opacity(.13) for i in range(12)],planes[0].animate.set_opacity(.2))
        self.act_to(8.5,*[tiles[i].animate.shift(LEFT*2.85) for i in range(12,24)],FadeOut(planes[1]),*[FadeOut(tiles[i]) for i in range(12)],FadeOut(planes[0]))
        self.act_to(9.4,FadeTransform(footer,self.foot('The selected view has rows and columns. No layer axis.')))
        self.finish()


class SelectRow(VolumeScene):
    def construct(self):
        self.heading('Then choose a row.', 'row = volume[1, 1]    →    second index: 1')
        tiles=self.tiles(lambda i: volume_position(i)+LEFT*2.85,range(12,24))
        self.add(*tiles.values(),self.foot('(3, 4) → (4,)'))
        rowbox=SurroundingRectangle(VGroup(*[tiles[i] for i in range(16,20)]),color=GREEN,buff=.12,corner_radius=.1)
        self.hold_to(1.3)
        self.act_to(3.7,Create(rowbox),*[tiles[i].animate.set_opacity(.12) for i in tiles if i not in range(16,20)])
        self.act_to(7,*[tiles[i].animate.move_to([(i-17.5)*1.25,0,0]).scale(1.35) for i in range(16,20)],FadeOut(rowbox))
        self.act_to(8.6,FadeIn(text('16       17       18       19',22,GREEN).move_to([0,-2,0])),*[FadeOut(tiles[i]) for i in tiles if i not in range(16,20)])
        self.finish()


class SliceColumns(VolumeScene):
    def construct(self):
        self.heading('Keep every other column.', 'every_other = volume[:, :, ::2]')
        tiles=self.tiles();planes=self.planes();footer=self.foot('Keep all layers and rows. Step through columns by 2.')
        self.add(planes,*tiles.values(),footer)
        labels=VGroup(*[text(c,16,MUTED).move_to([-2.85+l*5.7+(c-1.5)*.85,1.63,0]) for l in range(2) for c in range(4)])
        self.add(labels)
        selected=[i for i in tiles if i%4 in (0,2)];excluded=[i for i in tiles if i not in selected]
        windows=VGroup(*[SurroundingRectangle(VGroup(*[tiles[l*12+r*4+c] for r in range(3)]),color=BLUE,buff=.07,corner_radius=.08) for l in range(2) for c in (0,2)])
        self.hold_to(1.8)
        self.act_to(3.6,Create(windows),*[tiles[i].animate.set_opacity(.12) for i in excluded])
        self.hold_to(4.5)
        self.act_to(8.2,FadeOut(windows),FadeOut(labels),*[tiles[i].animate.move_to([-2.85+i//12*5.7+((i%4)//2-.5)*.85,.95-(i%12)//4*.85,0]) for i in selected],*[FadeOut(tiles[i]) for i in excluded])
        self.act_to(9.4,FadeTransform(footer,self.foot('(2, 3, 4) → (2, 3, 2)   ·   same selected values')))
        self.finish()


class Transpose(VolumeScene):
    def construct(self):
        self.heading('A row becomes a column.', 'transposed = volume.transpose(1, 2)')
        tiles=self.tiles();planes=self.planes();footer=self.foot('(2, 3, 4) → (2, 4, 3)')
        self.add(planes,*tiles.values(),footer)
        self.hold_to(2.5)
        self.act_to(6.7,*[obj.animate.move_to(volume_position(i,True)) for i,obj in tiles.items()],rate_func=smooth)
        self.hold_to(7)
        ring=SurroundingRectangle(tiles[6],color=GREEN,buff=.09,corner_radius=.1)
        self.act_to(8.7,Create(ring),FadeTransform(footer,self.foot('[0, 1, 2] → [0, 2, 1]   ·   the value is still 6')))
        self.finish()


class Output(VolumeScene):
    def construct(self):
        self.heading('The result, written out.', 'print(transposed)')
        # Match PyTorch's displayed transpose, including both layers.
        lines=['tensor([[[ 0,  4,  8],','         [ 1,  5,  9],','         [ 2,  6, 10],','         [ 3,  7, 11]],','','        [[12, 16, 20],','         [13, 17, 21],','         [14, 18, 22],','         [15, 19, 23]]])']
        output=Text('\n'.join(lines),font='Menlo',font_size=25,line_spacing=1,color=INK).move_to([0,0,0])
        self.add(self.foot('Switch to Visualizer to inspect the executed tensor.'))
        self.act_to(3,FadeIn(output,shift=UP*.15))
        self.finish()
